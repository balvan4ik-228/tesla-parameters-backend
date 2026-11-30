import { Controller, Post, Body, Res, Req, UseGuards, HttpCode } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiCookieAuth } from '@nestjs/swagger';
import { AuthService } from '../auth/auth.service';
import { RegisterDriverDto, LoginDriverDto } from './dto/drivers.dto';
import { SessionGuard } from '../auth/guards/session.guard';

@ApiTags('Пользователи (Drivers)')
@Controller('api/drivers')
export class DriversApiController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Регистрация нового водителя' })
  @ApiResponse({ status: 201, description: 'Успешная регистрация' })
  @ApiResponse({ status: 409, description: 'Логин уже занят' })
  async register(@Body() dto: RegisterDriverDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Аутентификация и получение куки сессии' })
  @ApiResponse({ status: 200, description: 'Успешный вход. Устанавливается HttpOnly cookie sessionId' })
  @ApiResponse({ status: 401, description: 'Неверный логин или пароль' })
  async login(@Body() dto: LoginDriverDto, @Res({ passthrough: true }) res: Response) {
    const { sessionId, driver } = await this.authService.login(dto);
    res.cookie('sessionId', sessionId, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/api',
      maxAge: 3600000,
    });
    return driver;
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @ApiCookieAuth('sessionId')
  @ApiOperation({ summary: 'Выход из системы (удаление сессии)' })
  @ApiResponse({ status: 200, description: 'Сессия удалена, кука очищена' })
  async logout(@Req() req: any, @Res({ passthrough: true }) res: Response) {
    const sessionId = req.cookies['sessionId'];
    if (sessionId) {
      await this.authService.logout(sessionId);
    }
    res.clearCookie('sessionId', { path: '/api' });
    return { status: 'ok' };
  }
}
