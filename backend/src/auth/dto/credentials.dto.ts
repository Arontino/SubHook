import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { trimString } from '../../common/validation/trim-string.js';

export class CredentialsDto {
  @ApiProperty({ example: 'anna@example.test' })
  @Transform(trimString)
  @IsEmail({}, { message: 'Введите корректный email' })
  @MaxLength(254)
  declare email: string;

  @ApiProperty({ example: 'CourseDemo2026!', minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8, { message: 'Пароль должен содержать от 8 символов' })
  @MaxLength(72)
  declare password: string;
}
