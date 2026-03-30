import { Injectable, ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import { Documents, DocDocument } from '../../../schemas/document.schema';
import { DocumentShare, DocumentShareDocument } from '../../../schemas/documentShare.schema'; 
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import {Types } from 'mongoose';
import {User, UserDocument} from '../../../schemas/user.schema'

@Injectable()
export class DocumentService {
  constructor(
    @InjectModel(Documents.name) private docModel: Model<DocDocument>,
    
    @InjectModel(DocumentShare.name) private shareModel: Model<DocumentShareDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async findAll(user: any): Promise<DocDocument[]> {
    const roleFilter = await this.buildRoleMatch(user);
    //return this.findAllWithFullDetails(roleFilter);
    return this.findAllWithSharedCountOnly(roleFilter);
  }

  /**
   * Option A: full details (shares array + shared_users)
   */
  private async findAllWithFullDetails(roleFilter: any): Promise<any[]> {
    return await this.docModel.aggregate([
      {
        $match: roleFilter,
      },
      {
        $lookup: {
          from: 'documentshares',
          localField: '_id',
          foreignField: 'document_id',
          as: 'shares',
        },
      },
      /*{
        $lookup: {
          from: 'users',
          localField: 'shares.shared_with_user_id',
          foreignField: '_id',
          as: 'shared_with_users',
        },
      },*/
      {
        $addFields: {
          shared_count: { $size: '$shares' },
        },
      },
    ]);
  }

  /**
   * Optimized count only (no shares array)
   */
  async findAllWithSharedCountOnly(roleFilter: any): Promise<any[]> {
    return this.docModel.aggregate([
      ...(roleFilter ? [{ $match: roleFilter }] : []),
      {
        $lookup: {
          from: 'documentshares',
          let: { docId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$document_id', '$$docId'] } } },
            { $count: 'count' },
          ],
          as: 'shares_count',
        },
      },
      {
        $addFields: {
          shared_count: { $ifNull: [{ $arrayElemAt: ['$shares_count.count', 0] }, 0] },
        },
      },
      { $project: { shares_count: 0 } },
    ]);
  }

  private async buildRoleMatch(user: any): Promise<any> {
    switch (user.role) {
      case 'ADMIN':
        return { firm_id: user?.firm_id };
      case 'LAWYER':
        return { owner_id: user?.sub };
      case 'CLIENT':
        const shares = await this.shareModel.find({shared_with_user_id: new Types.ObjectId(user._id)});
        const docIds = shares.map((s) => new Types.ObjectId(s.document_id));
        if (!docIds.length) return { _id: { $in: [] } }; 
        return { _id: { $in: docIds } };
      default:
        throw new ForbiddenException('Access denied');
    }
  }

  async create(dto, file: Express.Multer.File, user) {
    if (user.role !== 'LAWYER') {
      throw new ForbiddenException('Only lawyers can upload');
    }
    const document = await this.docModel.create({
      ...dto,
      owner_id: user._id,
      firm_id: user.firm_id,
    });

    try {
      const filePath = await this.handleFileUpload(file, document, user);
      document.file_path = filePath;
      await document.save();
      return document;
    } catch (error) {
      await this.docModel.findByIdAndDelete(document._id);
      throw error;
    }
  }

  private async handleFileUpload(
    file: Express.Multer.File,
    document: DocDocument,
    user: any,
  ): Promise<string> {
    const originalName = file.originalname.replace(/[^A-Za-z0-9.\-_]/g, '_');
    const filename = `${document._id}_${originalName}`;
    const folder = `documents/firm_${user.firm_id}`;
    if (process.env.STORAGE_TYPE === 'local') {
      const uploadPath = `uploads/${folder}`;
      fs.mkdirSync(uploadPath, { recursive: true });
      const newPath = path.join(uploadPath, filename);
      fs.renameSync(file.path, newPath);
      return newPath;
    }
    if (process.env.STORAGE_TYPE === 'aws') {
      return (file as any).key;
    }

    throw new Error('Invalid storage type');
  }

  async findSingleDocById(id: string, user: any): Promise<DocDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid document ID');
    }
    const document = await this.docModel.findById(id).orFail().exec();
    switch (user.role) {
      case 'LAWYER':
        if (document.owner_id.toString() !== user._id) {
          throw new ForbiddenException('Access denied');
        }
        break;
      case 'ADMIN':
        if (document.firm_id.toString() !== user.firm_id) {
          throw new ForbiddenException('Access denied');
        }
        break;
      case 'CLIENT':
        const shared = await this.shareModel.findOne({
          document_id: document._id,
          shared_with_user_id: user._id,
        });
        if (!shared) {
          throw new ForbiddenException('Access denied');
        }
        break;
      default:
        throw new ForbiddenException('Access denied');
    }

    return document;
  }

  async share(docId: string, sharedWithUserId: string, permission: 'VIEW' | 'EDIT', user: any) {
    const document = await this.docModel.findById(docId).orFail().exec();;
    if (
      user.role === 'LAWYER' && document?.owner_id.toString() !== user._id ||
      user.role === 'ADMIN' && document?.firm_id.toString() !== user.firm_id
    ) {
      throw new ForbiddenException('You cannot share this document');
    }

    const targetUser = await this.userModel.findOne({
      _id: sharedWithUserId,
      firm_id: user.firm_id,
      role: 'CLIENT',
    });

    if (!targetUser) {
      throw new BadRequestException('Document can only be shared with clients in your firm');
    }

    const share = await this.shareModel.create({
      document_id: document._id,
      shared_with_user_id: targetUser._id,
      firm_id: user.firm_id,
      permission,
    }); 
    await this.docModel.findByIdAndUpdate(document._id, { $inc: { shared_count: 1 },});
    return share;
  }

  /**
   * Get all documents shared with the current client
   */
  async sharedWithMe(user: any, page = 1, limit = 25) {
    const shares = await this.shareModel
      .find({ shared_with_user_id: new Types.ObjectId(user._id),permission: 'VIEW',})
      .populate('document_id') // populate the actual Documents
      .skip((page - 1) * limit)
      .limit(limit)
      .exec();
    const documents = shares
      .map((s) => s.document_id)
      .filter(Boolean); // remove nulls if any
    return documents;
  }
  
  async DocSharedWithMe(user: any) {
    const shares = await this.shareModel.find({
      shared_with_user_id: new Types.ObjectId(user._id),
      permission: 'VIEW',
    });
    const docIds = shares.map((s) => s.document_id);
    return this.docModel.find({ _id: { $in: docIds } });
  }

  async searchDocuments(user: any, filter: string): Promise<DocDocument[]> {
    if (!filter || filter.trim() === '') {
      throw new BadRequestException('Search filter is required');
    }
    const searchFilter = {
      $or: [
        { title: { $regex: filter, $options: 'i' } },  
        { description: { $regex: filter, $options: 'i' } },
        { file_path: { $regex: filter, $options: 'i' } },
      ],
    };
    const roleFilter = await this.buildRoleMatch(user);
    const match = roleFilter ? { $and: [roleFilter, searchFilter] } : searchFilter;
    //return this.findAllWithFullDetails(match);
    return this.findAllWithSharedCountOnly(match);
  }
}