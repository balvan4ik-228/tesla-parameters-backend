import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParametersApiController } from './parameters-api.controller';
import { DriversApiController } from './drivers-api.controller';
import { ParametersApiService } from './parameters-api.service';
import { TeslaParameter } from '../tesla_parameters/entities/tesla-parameter.entity';
import { TeslaParameterLike } from '../tesla_parameters/entities/tesla-parameter-like.entity';
import { Driver } from '../tesla_parameters/entities/driver.entity';
import { MinioUploadService } from '../tesla_parameters/minio-upload.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TeslaParameter, TeslaParameterLike, Driver]),
    AuthModule,
  ],
  controllers: [ParametersApiController, DriversApiController],
  providers: [ParametersApiService, MinioUploadService],
})
export class ApiModule {}
