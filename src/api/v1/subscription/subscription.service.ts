import { Injectable ,NotFoundException } from '@nestjs/common';
import {CreateSubscriptionDto} from './dto/subscription.dto'
import {UpdateSubscriptionDto} from './dto/updateSubscription.dto'
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Subscription,SubscriptionDocument } from '../../../schemas/subscription.schema';
import { JwtService } from '@nestjs/jwt';
import {Types } from 'mongoose';
import { FirmSubscription, FirmSubscriptionDocument } from '../../../schemas/firmSubscription.schema';
import { AppSetting, AppSettingDocument } from '../../../schemas/appSetting.schema';
import { Firm, FirmDocument } from '../../../schemas/firm.schema';

@Injectable()
export class SubscriptionService {
    constructor(
        @InjectModel(Subscription.name) private readonly subscriptionModel: Model<SubscriptionDocument>,
        @InjectModel(AppSetting.name) private appSettingModel: Model<AppSettingDocument>,
        @InjectModel(FirmSubscription.name) private firmSubModel: Model<FirmSubscriptionDocument>,
        @InjectModel(Firm.name) private firmModel: Model<FirmDocument>,
        private jwtService: JwtService
    ) {}

    async findAll(): Promise<Subscription[]> {
        return this.subscriptionModel.find().orFail().exec();
    }

    async create(dto: CreateSubscriptionDto) {
        const sub = new this.subscriptionModel(dto);
        await sub.save();
        if (dto.is_default) {
            await this.changeDefault(sub._id); 
        }
        return sub;
    }

    async getDefault(): Promise<SubscriptionDocument> {
        const setting = await this.appSettingModel.findOne({ key: 'default_subscription_id' }).orFail().exec();;
        if (!setting || !setting.value) throw new NotFoundException('Default subscription not configured');
        const subscription = await this.subscriptionModel.findById(setting.value);
        if (!subscription) throw new NotFoundException('Default subscription not found');
        return subscription;
    }

    async findOne(id: string): Promise<SubscriptionDocument> {
        if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Invalid subscription ID');
        return await this.subscriptionModel.findById(id).orFail().exec();
    }

   /** Update subscription */
    async update(id: string, dto: UpdateSubscriptionDto): Promise<Subscription> {
        if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Invalid subscription ID');
        const updated = await this.subscriptionModel.findByIdAndUpdate(id, dto, { new: true }).exec();
        if (!updated) throw new NotFoundException('Subscription not found');

        if (dto.is_default) {
            await this.changeDefault(updated._id);
        }
        return updated;
    }

    async remove(id: string): Promise<{ success: boolean }> {

        if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Invalid subscription ID');

        const assignedFirm = await this.firmSubModel.findOne({ subscription_id: id }).orFail().exec();
        if (assignedFirm) throw new Error('Cannot delete subscription currently assigned to a firm');

        const result = await this.subscriptionModel.findByIdAndDelete(id).exec();
        if (!result) throw new NotFoundException('Subscription not found');

        const setting = await this.appSettingModel.findOne({ key: 'default_subscription_id' });
        if (setting && setting.value?.toString() === id) {
            setting.value = undefined;
            await setting.save();
        }

        return { success: true };
    }

/*************
 * 
 */

  /** Change default subscription and update all relevant firm snapshots */
    async changeDefault(newDefaultId: Types.ObjectId) {
        await this.setDefaultSubscription(newDefaultId);
        const newDefaultSub = await this.subscriptionModel.findById(newDefaultId).orFail().exec();
        // Update only firms with previous default snapshots
        const defaultSnapshots = await this.firmSubModel.find({
          is_default_assigned: true,
          ended_at: null,
        });
    
        const firmIds = defaultSnapshots.map(s => s.firm_id);
        const firms = await this.firmModel.find({ _id: { $in: firmIds } });
    
        for (const firm of firms) {
          await this.createFirmSubscriptionSnapshot(firm, newDefaultSub, true);
        }
    }
    /** Assign default subscription when creating a new firm */
    async assignDefaultToFirm(firm: FirmDocument): Promise<FirmSubscriptionDocument> {
        const setting = await this.appSettingModel.findOne({ key: 'default_subscription_id' });
        if (!setting || !setting.value) throw new Error('Default subscription not configured');
    
        const defaultSub = await this.subscriptionModel.findById(setting.value);
        if (!defaultSub) throw new NotFoundException('Default subscription not found');
    
        const snapshot = await this.createFirmSubscriptionSnapshot(firm, defaultSub, true);
        return snapshot;
    }
    
    /** Create a new subscription snapshot for a firm */
    public async createFirmSubscriptionSnapshot(
        firm: FirmDocument,
        subscription: SubscriptionDocument,
        isDefault = false,
    ): Promise<FirmSubscriptionDocument> {
        // End previous snapshot
        if (firm.current_subscription_id) {
            await this.firmSubModel.findByIdAndUpdate(firm.current_subscription_id, { ended_at: new Date() });
        }
    
        // Create new snapshot
        const snapshot = await this.firmSubModel.create({
        firm_id: firm._id,
        subscription_id: subscription._id,
        name: subscription.name,
        max_admins: subscription.max_admins,
        max_lawyers: subscription.max_lawyers,
        max_clients: subscription.max_clients,
        max_documents_per_user: subscription.max_documents_per_user,
        startedAt: new Date(),
        is_default_assigned: isDefault,
        });
    
        // Update firm's current subscription
        firm.current_subscription_id = snapshot._id;
        await firm.save();
    
        return snapshot;
    }
      
    /** Set platform default subscription in AppSetting */
    private async setDefaultSubscription(subscriptionId: Types.ObjectId): Promise<AppSettingDocument> {
        let setting = await this.appSettingModel.findOne({ key: 'default_subscription_id' });
    
        if (!setting) {
        setting = await this.appSettingModel.create({ key: 'default_subscription_id', value: subscriptionId });
        } else {
        setting.value = subscriptionId;
        await setting.save();
        }
    
        return setting;
    }
}
