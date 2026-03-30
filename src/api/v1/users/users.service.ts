import { Injectable, BadRequestException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from '../../../schemas/user.schema';
import { Firm, FirmDocument } from '../../../schemas/firm.schema';
import { CreateUserDto } from './dto/createUser.dto';
import { SubscriptionDocument } from '../../../schemas/subscription.schema';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Firm.name) private firmModel: Model<FirmDocument>,
    private jwtService: JwtService,
  ) {}

    async create(dto: CreateUserDto, currentUser: UserDocument): Promise<UserDocument> {
        const firmId = this.getFirmIdForRole(dto.role as 'ADMIN' | 'LAWYER' | 'CLIENT', dto.firm_id, currentUser);
        const firm = await this.firmModel.findById(firmId).populate('current_subscription_id').exec();
        if (!firm) throw new NotFoundException('Firm not found');
        await this.checkRoleLimit(firm, dto.role as 'ADMIN' | 'LAWYER' | 'CLIENT');

        const user = new this.userModel({
            name: dto.name,
            email: dto.email,
            password: dto.password, 
            role: dto.role,
            firm_id: firmId,
        });
        return await user.save();
    }

    async getFirmUsers(currentUser: UserDocument) {
        if (currentUser.role === 'SYSTEM_ADMIN') {
            return await this.userModel.find().populate('firm_id').exec();
        }
        return await this.userModel.find({ firm_id: currentUser.firm_id.toString() }).populate('firm_id').exec();
    }

    async getProfile(userId: string) {
        const user = await this.userModel.findById(userId).populate('firm_id').exec();
        if (!user) throw new NotFoundException('User not found');
        return user;
    }

    private async checkRoleLimit(firm: FirmDocument, role: 'ADMIN' | 'LAWYER' | 'CLIENT') {
        const subscription: SubscriptionDocument = firm.current_subscription_id as any;
        if (!subscription) {
            throw new BadRequestException('Firm has no active subscription');
        }
        const roleLimits = {
            ADMIN: subscription.max_admins,
            LAWYER: subscription.max_lawyers,
            CLIENT: subscription.max_clients,
        };
        const existingCount = await this.userModel.countDocuments({ firm_id: firm?._id.toString, role });
        if (existingCount >= roleLimits[role]) {
            throw new BadRequestException(`${role} limit reached for this firm`);
        }
    }

    private getFirmIdForRole(dtoRole: 'ADMIN' | 'LAWYER' | 'CLIENT', dtoFirmId: string | undefined, currentUser: UserDocument): string {
        if (currentUser.role === 'SYSTEM_ADMIN') {
            if (dtoRole !== 'ADMIN') throw new UnauthorizedException('System admin can only create ADMIN users');
            if (!dtoFirmId) throw new BadRequestException('Firm ID is required for creating ADMIN');
            return dtoFirmId;
        } else {
            if (!['LAWYER','CLIENT'].includes(dtoRole)) throw new UnauthorizedException('Admins can only create LAWYER or CLIENT');
            return currentUser?.firm_id?.toString();
        }
    }
}