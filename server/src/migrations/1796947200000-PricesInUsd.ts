import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Prices switched from EUR (market.csgo.com) to USD (TastyRock). The stored EUR prices are cleared
 * and the price sync refills them in USD on the next start.
 */
export class PricesInUsd1796947200000 implements MigrationInterface {
  name = 'PricesInUsd1796947200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "item" SET "price" = NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "item" SET "price" = NULL`);
  }
}
