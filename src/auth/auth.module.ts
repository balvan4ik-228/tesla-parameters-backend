import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Driver } from '../tesla_parameters/entities/driver.entity';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { SessionGuard } from './guards/session.guard';
import { OptionalSessionGuard } from './guards/optional-session.guard';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Driver])],
  providers: [AuthService, SessionService, SessionGuard, OptionalSessionGuard],
  exports: [AuthService, SessionService, SessionGuard, OptionalSessionGuard],
})
export class AuthModule {}
