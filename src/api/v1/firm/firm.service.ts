import { Injectable, NotFoundException, BadRequestException} from '@nestjs/common';
import { CreateFirmDto } from './dto/firm.dto';
import { UpdateFirmDto } from './dto/updateFirm.dto';
import {Firm, FirmDocument} from '../../../schemas/firm.schema';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { SubscriptionService } from '../subscription/subscription.service';
import { SubscriptionDocument } from '../../../schemas/subscription.schema';
import { AppSetting, AppSettingDocument } from '../../../schemas/appSetting.schema';
import {Types } from 'mongoose';

@Injectable()
export class FirmService {
    constructor(
        @InjectModel(Firm.name) private firmModel: Model<FirmDocument>,
        @InjectModel(AppSetting.name) private appSettingModel: Model<AppSettingDocument>,
        private jwtService: JwtService,
        private readonly subscriptionService: SubscriptionService,
    ) {}
    
    async create(dto: CreateFirmDto): Promise<FirmDocument> {
        const defaultSetting = await this.appSettingModel.findOne({ key: 'default_subscription_id' });
        const defaultSubscriptionId = defaultSetting?.value?.toString();
        let subscription: SubscriptionDocument;
        let isDefaultAssigned = false;
        if (dto.subscription_id) {
            if (!Types.ObjectId.isValid(dto.subscription_id)) {
                throw new BadRequestException('Invalid subscription ID');
            }
            subscription = await this.subscriptionService.findOne(dto.subscription_id.toString());
            if (!subscription) throw new BadRequestException('Subscription not found');
            isDefaultAssigned = dto.subscription_id.toString() === defaultSubscriptionId;
        } else {
            if (!defaultSubscriptionId) {
                throw new BadRequestException('Cannot create firm: no valid subscription provided');
            }
            subscription = await this.subscriptionService.findOne(defaultSubscriptionId);
            isDefaultAssigned = true;
        }
        const firm = new this.firmModel({ name: dto.name, status: dto.status ?? true });
        await firm.save();
        const snapshot = await this.subscriptionService['createFirmSubscriptionSnapshot'](
            firm,
            subscription,
            isDefaultAssigned // true only if this subscription is default
        );
        firm.current_subscription_id = snapshot._id;
        await firm.save();
        return firm;
    }

    async findAll() {
       // return this.firmModel.find().exec();
        return this.firmModel.find()
        .populate('currentSubscription', 'subscription_id name max_admins max_lawyers max_documents_per_user')
        .exec();
    }

    async findOne(id: string) {
        return  await this.firmModel.findById(id)
        .populate('currentSubscription', 'subscription_id name max_admins max_lawyers max_documents_per_user')
        .orFail()
        .exec();
    }

    async update(id: string, dto: UpdateFirmDto): Promise<FirmDocument> {
        const firm = await this.firmModel.findById(id).orFail().exec();
        if (dto.subscription_id) {
            if (!Types.ObjectId.isValid(dto.subscription_id)) {
                throw new BadRequestException('Invalid subscription ID');
            }

            const subscription = await this.subscriptionService.findOne(dto.subscription_id.toString());
            if (!subscription) throw new BadRequestException('Subscription not found');

            const existsInAppSetting = await this.appSettingModel.exists({ value: dto.subscription_id });
            const isDefaultAssigned = existsInAppSetting?true:false;
            const snapshot = await this.subscriptionService['createFirmSubscriptionSnapshot'](
                firm,
                subscription,
                isDefaultAssigned
            );
            firm.current_subscription_id = snapshot._id;
        }

        if (dto.name !== undefined) firm.name = dto.name;
        if (dto.status !== undefined) firm.status = dto.status;

        await firm.save();
        return firm;
    }

    async remove(id: string) {
        const firm = await this.firmModel.findByIdAndDelete(id).orFail().exec();;
        if (!firm) throw new NotFoundException('Firm not found');
        return { message: 'Firm deleted successfully' };
    }
}


