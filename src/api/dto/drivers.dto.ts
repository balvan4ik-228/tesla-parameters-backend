import { IsString, MinLength, IsOptional } from 'class-validator';

export class RegisterDriverDto {
  @IsString()
  @MinLength(3)
  login: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsOptional()
  fullName?: string;
}

export class LoginDriverDto {
  @IsString()
  login: string;

  @IsString()
  password: string;
}
