import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export const REPORT_KINDS = [
  'CLOSED',
  'WRONG_HOURS',
  'WRONG_ADDRESS',
  'NOT_ACCEPTED',
  'OTHER',
] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export class CreateReportDto {
  @IsEnum(REPORT_KINDS)
  kind: ReportKind;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
