import { IsEmail, IsString, Length } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  // 72 is the most that some hashing schemes read; long passphrases are fine
  @IsString()
  @Length(8, 72)
  password: string;

  @IsString()
  @Length(2, 100)
  name: string;

  // No role field: every new account is a STUDENT (the default in the schema).
  // With forbidNonWhitelisted, a request that sends "role" gets 400.
}
