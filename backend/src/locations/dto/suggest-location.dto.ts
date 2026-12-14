import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

// Same list as MATERIALS in src/lib/constants.ts.
const MATERIALS = [
  'plastic',
  'paper',
  'glass',
  'metal',
  'aluminium',
  'bottles',
  'clothes',
  'electronics',
  'batteries',
  'industrial',
];

export class SuggestLocationDto {
  @IsString() @MinLength(3) @MaxLength(120) name: string;
  @IsString() @MinLength(5) @MaxLength(300) address: string;
  @IsString() @MinLength(10) @MaxLength(2000) description: string;
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(MATERIALS, { each: true })
  materials: string[];
  @IsNumber() @IsLatitude() lat: number;
  @IsNumber() @IsLongitude() lng: number;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(300)
  website?: string;
}
