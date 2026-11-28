import { Currency, ProductCategory } from "@astrum/db/enums";
import { Expose, Transform } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsISO8601,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { MAX_PRODUCT_QUANTITY } from "../../product/constants/product.constants";
import { SELLER_PRODUCT_MAX_IMAGES } from "../constants/seller-product.constants";

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === "string" ? value.trim() : value;

export class UpdateProductDto {
  @Expose()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  name!: string;

  @Expose()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(1000)
  description!: string;

  @Expose()
  @IsInt()
  @Min(0)
  @Max(MAX_PRODUCT_QUANTITY)
  quantity!: number;

  @Expose()
  @IsNumber()
  @IsPositive()
  price!: number;

  @Expose()
  @IsNumber()
  @Min(0)
  @IsOptional()
  discount?: number | null;

  @Expose()
  @IsEnum(ProductCategory)
  category!: ProductCategory;

  @Expose()
  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency;

  @Expose()
  @IsArray()
  @ArrayMaxSize(SELLER_PRODUCT_MAX_IMAGES)
  @IsUrl({}, { each: true })
  @IsOptional()
  images?: string[];

  @Expose()
  @IsUrl()
  previewImage!: string;

  @Expose()
  @IsISO8601()
  updatedAt!: string;
}
