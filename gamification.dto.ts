import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateBadgeDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  name: string;

  @IsString()
  @MinLength(5)
  @MaxLength(300)
  description: string;

  @IsString()
  unlockCriteria: string;
}
