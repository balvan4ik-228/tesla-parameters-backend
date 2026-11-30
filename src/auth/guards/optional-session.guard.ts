import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { SessionService } from '../session.service';
import { Driver } from '../../tesla_parameters/entities/driver.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class OptionalSessionGuard implements CanActivate {
  constructor(
    private readonly sessionService: SessionService,
    @InjectRepository(Driver) private readonly driverRepo: Repository<Driver>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const sessionId = req.cookies?.['sessionId'];

    if (sessionId) {
      const driverId = await this.sessionService.getDriverId(sessionId);
      if (driverId) {
        const driver = await this.driverRepo.findOne({ where: { id: driverId } });
        if (driver) {
          req.user = { driverId: driver.id, driver };
        }
      }
    }
    return true; // Пропускает всех (и гостей, и авторизованных)
  }
}
