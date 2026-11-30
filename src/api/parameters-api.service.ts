import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TeslaParameter, TeslaParameterStatus } from '../tesla_parameters/entities/tesla-parameter.entity';
import { TeslaParameterLike } from '../tesla_parameters/entities/tesla-parameter-like.entity';
import { MinioUploadService } from '../tesla_parameters/minio-upload.service';
import { PublishParameterDto } from './dto/parameters.dto';

@Injectable()
export class ParametersApiService {
  constructor(
    @InjectRepository(TeslaParameter)
    private readonly parameterRepo: Repository<TeslaParameter>,
    @InjectRepository(TeslaParameterLike)
    private readonly likeRepo: Repository<TeslaParameterLike>,
    private readonly minioService: MinioUploadService,
  ) {}

  async findAll(minCurrent: number | undefined, currentUserId: number | null) {
    const query = this.parameterRepo.createQueryBuilder('param')
      .where('param.status = :status', { status: TeslaParameterStatus.Published });

    if (minCurrent !== undefined) {
      query.andWhere('param.currentA >= :minCurrent', { minCurrent });
    }

    const params = await query.getMany();

    return params.map(p => ({
      ...p,
      isOwner: currentUserId ? p.creatorId === currentUserId : false,
    }));
  }

  async getFeed(id: number | undefined, next: boolean, currentUserId: number | null) {
    let param: TeslaParameter | null = null;

    if (id && next) {
      param = await this.parameterRepo.createQueryBuilder('param')
        .where('param.status = :status', { status: TeslaParameterStatus.Published })
        .andWhere('param.id > :id', { id })
        .orderBy('param.id', 'ASC')
        .getOne();

      if (!param) {
        param = await this.parameterRepo.findOne({
          where: { status: TeslaParameterStatus.Published },
          order: { id: 'ASC' }
        });
      }
    } else if (id) {
      param = await this.parameterRepo.findOne({
        where: { id, status: TeslaParameterStatus.Published }
      });
    } else {
      param = await this.parameterRepo.findOne({
        where: { status: TeslaParameterStatus.Published },
        order: { id: 'ASC' }
      });
    }

    if (!param) throw new NotFoundException('No published parameters found');

    let isLiked = false;
    if (currentUserId) {
      const like = await this.likeRepo.findOne({
        where: { teslaParameter: { id: param.id }, driver: { id: currentUserId } },
      });
      isLiked = !!like;
    }

    return { ...param, isLiked };
  }

  async getDraft(driverId: number) {
    const draft = await this.parameterRepo.findOne({
      where: { creatorId: driverId, status: TeslaParameterStatus.Draft },
    });
    if (!draft) throw new NotFoundException('Draft not found');
    return draft;
  }

  async create(driverId: number, parameterName: string, files: any) {
    const existingDraft = await this.parameterRepo.findOne({
      where: { creatorId: driverId, status: TeslaParameterStatus.Draft },
    });
    if (existingDraft) {
      throw new BadRequestException('Draft already exists');
    }

    let imageKey = '';
    let videoKey = '';

    if (files?.image?.[0]) {
      imageKey = await this.minioService.uploadImage(files.image[0]);
    }
    if (files?.video?.[0]) {
      videoKey = await this.minioService.uploadVideo(files.video[0]);
    }

    const newParam = this.parameterRepo.create({
      parameterName,
      status: TeslaParameterStatus.Draft,
      creatorId: driverId,
      imageKey,
      videoKey,
    });

    return this.parameterRepo.save(newParam);
  }

  async publish(driverId: number, id: number, dto: PublishParameterDto) {
    const param = await this.parameterRepo.findOne({ where: { id } });
    if (!param) throw new NotFoundException('Parameter not found');
    if (param.creatorId !== driverId) throw new ForbiddenException('Not your parameter');
    if (param.status !== TeslaParameterStatus.Draft) throw new BadRequestException('Can only publish drafts');

    param.status = TeslaParameterStatus.Published;
    param.shortDescription = dto.shortDescription;
    param.currentA = dto.currentA;
    param.powerW = dto.powerW;

    return this.parameterRepo.save(param);
  }

  async softDelete(driverId: number, id: number) {
    const param = await this.parameterRepo.findOne({ where: { id } });
    if (!param) throw new NotFoundException('Parameter not found');
    if (param.creatorId !== driverId) throw new ForbiddenException('Not your parameter');
    if (param.status === TeslaParameterStatus.Deleted) throw new BadRequestException('Already deleted');

    param.status = TeslaParameterStatus.Deleted;
    await this.parameterRepo.save(param);
  }

  async toggleLike(driverId: number, parameterId: number, value: number) {
    const param = await this.parameterRepo.findOne({
      where: { id: parameterId, status: TeslaParameterStatus.Published }
    });
    if (!param) throw new NotFoundException('Parameter not found');

    const existingLike = await this.likeRepo.findOne({
      where: { teslaParameter: { id: parameterId }, driver: { id: driverId } },
    });

    if (value === 1 && !existingLike) {
      await this.likeRepo.save(this.likeRepo.create({ teslaParameter: param, driver: { id: driverId } as any }));
    } else if (value === 0 && existingLike) {
      await this.likeRepo.remove(existingLike);
    }

    const likesCount = await this.likeRepo.count({ where: { teslaParameter: { id: parameterId } } });
    return { ...param, likesCount, isLiked: value === 1 };
  }
}
