import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { SessionService } from '../session.service';
import { Driver } from '../../tesla_parameters/entities/driver.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessionService: SessionService,
    @InjectRepository(Driver) private readonly driverRepo: Repository<Driver>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const sessionId = req.cookies?.['sessionId'];

    if (!sessionId) throw new UnauthorizedException('No session');

    const driverId = await this.sessionService.getDriverId(sessionId);
    if (!driverId) throw new UnauthorizedException('Invalid session');

    const driver = await this.driverRepo.findOne({ where: { id: driverId } });
    if (!driver) throw new UnauthorizedException('Driver not found');

    req.user = { driverId: driver.id, driver }; // Прокидываем юзера
    return true;
  }
}
