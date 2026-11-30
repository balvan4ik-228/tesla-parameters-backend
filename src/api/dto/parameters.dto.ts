import { IsString, IsNumber, IsOptional, Min, Max, IsNotEmpty } from 'class-validator';

export class PublishParameterDto {
  @IsString()
  @IsNotEmpty()
  shortDescription: string;

  @IsNumber()
  @Min(0)
  currentA: number;

  @IsNumber()
  @Min(0)
  powerW: number;
}
