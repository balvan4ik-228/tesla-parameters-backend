import {
  Controller,
  Get,
  Post,
  Param,
  Render,
  Body,
  NotFoundException,
  Res,
  UploadedFiles,
  UseInterceptors,
  ParseIntPipe
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Response } from 'express';
import { TeslaParametersService } from './tesla_parameters.service';
import { MinioUploadService } from './minio-upload.service';
import { MinioObjectsService } from './minio-objects.service';

@ApiExcludeController() // <-- Скрывает контроллер из Swagger
@Controller()
export class TeslaParametersController {
  constructor(
    private readonly parametersService: TeslaParametersService,
    private readonly minioUploadService: MinioUploadService,
    private readonly minioObjectsService: MinioObjectsService,
  ) {}

  @Get(['parameter-feed', 'parameter-feed/:parameterId'])
  @Render('parameter-feed')
  async getFeed(@Param('parameterId') parameterId?: string) {
    // Логика для ленты (упрощенная)
    return { title: 'Лента', parameterId: parameterId || null };
  }

  @Get('parameter-draft')
  @Render('parameter-draft')
  async getDraft() {
    return { title: 'Черновик' };
  }

  @Post('parameter-draft')
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'image', maxCount: 1 },
    { name: 'video', maxCount: 1 },
  ], { storage: memoryStorage() }))
  async createDraft(
    @Body() body: any,
    @UploadedFiles() files: any,
    @Res() res: Response
  ) {
    // Логика создания черновика
    return res.redirect('/parameter-draft');
  }

  @Post('parameter-draft/publish')
  async publishDraft(@Body() body: any, @Res() res: Response) {
    // Логика публикации
    return res.redirect('/parameters');
  }

  @Get('parameters')
  @Render('parameters')
  async getParameters() {
    return { title: 'Все параметры' };
  }

  @Post('parameters/:parameterId/delete')
  async deleteParameter(
    @Param('parameterId', ParseIntPipe) parameterId: number,
    @Res() res: Response
  ) {
    // Логика удаления
    return res.redirect('/parameters');
  }
}
