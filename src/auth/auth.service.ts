import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Driver } from '../tesla_parameters/entities/driver.entity';
import { SessionService } from './session.service';
import { RegisterDriverDto, LoginDriverDto } from '../api/dto/drivers.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Driver)
    private readonly driverRepo: Repository<Driver>,
    private readonly sessionService: SessionService,
  ) {}

  async register(dto: RegisterDriverDto) {
    const existing = await this.driverRepo.findOne({ where: { login: dto.login } });
    if (existing) throw new ConflictException('Login already exists');

    // Хешируем пароль
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const driver = this.driverRepo.create({
      login: dto.login,
      fullName: dto.fullName || dto.login,
      passwordHash, // сохраняем хеш
    });

    const saved = await this.driverRepo.save(driver);
    return { id: saved.id, login: saved.login, fullName: saved.fullName };
  }

  async login(dto: LoginDriverDto) {
    const driver = await this.driverRepo.findOne({ where: { login: dto.login } });
    if (!driver) throw new UnauthorizedException('Invalid credentials');

    // Сверяем пароль с хешем
    const isPasswordValid = await bcrypt.compare(dto.password, driver.passwordHash);
    if (!isPasswordValid) throw new UnauthorizedException('Invalid credentials');

    const sessionId = await this.sessionService.create(driver.id);
    return {
      sessionId,
      driver: {
        id: driver.id,
        login: driver.login,
        fullName: driver.fullName,
        isModerator: driver.isModerator
      }
    };
  }

  async logout(sessionId: string): Promise<void> {
    await this.sessionService.destroy(sessionId);
  }
}
