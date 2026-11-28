import { PropertyLabel } from "@astrum/db/enums";
import {
  IsEnum,
  IsNotEmpty,
  IsString,
} from "class-validator";

export class ProductPropertyDto {
  @IsEnum(PropertyLabel)
  label!: PropertyLabel;

  @IsString()
  @IsNotEmpty()
  value!: string;
}
