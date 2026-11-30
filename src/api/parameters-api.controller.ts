import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  Req,
  UseInterceptors,
  UploadedFiles,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ApiTags, ApiOperation, ApiResponse, ApiCookieAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { ParametersApiService } from './parameters-api.service';
import { PublishParameterDto } from './dto/parameters.dto';
import { SessionGuard } from '../auth/guards/session.guard';
import { OptionalSessionGuard } from '../auth/guards/optional-session.guard';

@ApiTags('Параметры (Услуги)')
@Controller('api/parameters')
export class ParametersApiController {
  constructor(private readonly parametersService: ParametersApiService) {}

  @Get()
  @UseGuards(OptionalSessionGuard)
  @ApiOperation({ summary: 'Список опубликованных параметров с фильтрацией по силе тока' })
  async getAll(
    @Query('minCurrent') minCurrent: string,
    @Req() req: any,
  ) {
    const currentUserId = req.user?.driverId || null;
    const minVal = minCurrent ? Number(minCurrent) : undefined;
    return this.parametersService.findAll(minVal, currentUserId);
  }

  @Get('feed')
  @UseGuards(OptionalSessionGuard)
  @ApiOperation({ summary: 'Лента: первая, по ID или следующая карточка' })
  async getFeed(
    @Query('id') id: string,
    @Query('next') next: string,
    @Req() req: any,
  ) {
    const currentUserId = req.user?.driverId || null;
    const paramId = id ? Number(id) : undefined;
    const isNext = next === 'true';
    return this.parametersService.getFeed(paramId, isNext, currentUserId);
  }

  @Get('draft')
  @UseGuards(SessionGuard)
  @ApiCookieAuth('sessionId')
  @ApiOperation({ summary: 'Получить текущий черновик пользователя' })
  async getDraft(@Req() req: any) {
    return this.parametersService.getDraft(req.user.driverId);
  }

  @Post()
  @UseGuards(SessionGuard)
  @ApiCookieAuth('sessionId')
  @ApiOperation({ summary: 'Создать черновик с загрузкой фото и видео в MinIO' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        parameterName: { type: 'string', example: 'Поездка в Москву' },
        image: { type: 'string', format: 'binary' },
        video: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'image', maxCount: 1 },
        { name: 'video', maxCount: 1 },
      ],
      { storage: memoryStorage(), limits: { fileSize: 100 * 1024 * 1024 } },
    ),
  )
  async create(
    @Body('parameterName') parameterName: string,
    @UploadedFiles() files: { image?: Express.Multer.File[]; video?: Express.Multer.File[] },
    @Req() req: any,
  ) {
    if (!parameterName) throw new BadRequestException('Parameter name is required');
    return this.parametersService.create(req.user.driverId, parameterName, files);
  }

  @Put(':id/publish')
  @UseGuards(SessionGuard)
  @ApiCookieAuth('sessionId')
  @ApiOperation({ summary: 'Опубликовать черновик' })
  async publish(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: PublishParameterDto,
    @Req() req: any,
  ) {
    return this.parametersService.publish(req.user.driverId, id, dto);
  }

  @Delete(':id')
  @UseGuards(SessionGuard)
  @ApiCookieAuth('sessionId')
  @ApiOperation({ summary: 'Мягкое удаление параметра (soft delete)' })
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    await this.parametersService.softDelete(req.user.driverId, id);
    return { status: 'deleted' };
  }

  @Post(':id/like')
  @UseGuards(SessionGuard)
  @ApiCookieAuth('sessionId')
  @ApiOperation({ summary: 'Поставить (1) или снять (0) лайк' })
  async like(
    @Param('id', ParseIntPipe) id: number,
    @Body('value') value: number,
    @Req() req: any,
  ) {
    if (value !== 0 && value !== 1) throw new BadRequestException('Value must be 0 or 1');
    return this.parametersService.toggleLike(req.user.driverId, id, value);
  }
}
