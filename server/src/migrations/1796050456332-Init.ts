import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1796050456332 implements MigrationInterface {
  name = 'Init1796050456332';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "item" ("classId" character varying NOT NULL, "name" character varying NOT NULL, "appId" integer NOT NULL, "icon" character varying NOT NULL, "color" character varying(6), "price" double precision, CONSTRAINT "PK_e0bbac75b2836093a667039218b" PRIMARY KEY ("classId"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "inventory_item" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "quantity" integer NOT NULL, "inventoryId" uuid NOT NULL, "itemClassId" character varying NOT NULL, CONSTRAINT "UQ_06d1f28ff5c014efbce11a2df52" UNIQUE ("inventoryId", "itemClassId"), CONSTRAINT "PK_94f5cbcb5f280f2f30bd4a9fd90" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "inventory" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "appId" integer NOT NULL, "contextId" integer NOT NULL, "botSteamId" character varying NOT NULL, "refreshedAt" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "UQ_100e9a85b8b03dc90d7d89c37b3" UNIQUE ("botSteamId", "appId", "contextId"), CONSTRAINT "PK_82aa5da437c5bbfb80703b08309" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE TYPE "public"."user_roles_enum" AS ENUM('ADMIN', 'ITEMS_MANAGER', 'USER')`);
    await queryRunner.query(
      `CREATE TABLE "user" ("steamId" character varying NOT NULL, "roles" "public"."user_roles_enum" array NOT NULL DEFAULT '{USER}', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_1618b9764cfe5f193c45aa38277" PRIMARY KEY ("steamId"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "bot" ("steamId" character varying NOT NULL, "name" character varying NOT NULL DEFAULT '', "login" character varying NOT NULL DEFAULT '', "tradeLink" character varying NOT NULL DEFAULT '', "is2FA" boolean NOT NULL DEFAULT false, "isOnline" boolean NOT NULL DEFAULT false, "ownerSteamId" character varying NOT NULL, CONSTRAINT "PK_8ed47dbb4ed9d9f230a8fdbfbda" PRIMARY KEY ("steamId"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "inventory_item" ADD CONSTRAINT "FK_ce6b6a0a8ba96d183b0d2104621" FOREIGN KEY ("inventoryId") REFERENCES "inventory"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "inventory_item" ADD CONSTRAINT "FK_534a0490d87105f7b3382d2a518" FOREIGN KEY ("itemClassId") REFERENCES "item"("classId") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "inventory" ADD CONSTRAINT "FK_411650186a0aec346514555d449" FOREIGN KEY ("botSteamId") REFERENCES "bot"("steamId") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bot" ADD CONSTRAINT "FK_a6f4fd102556a0a0d5b1c4ae615" FOREIGN KEY ("ownerSteamId") REFERENCES "user"("steamId") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "bot" DROP CONSTRAINT "FK_a6f4fd102556a0a0d5b1c4ae615"`);
    await queryRunner.query(`ALTER TABLE "inventory" DROP CONSTRAINT "FK_411650186a0aec346514555d449"`);
    await queryRunner.query(`ALTER TABLE "inventory_item" DROP CONSTRAINT "FK_534a0490d87105f7b3382d2a518"`);
    await queryRunner.query(`ALTER TABLE "inventory_item" DROP CONSTRAINT "FK_ce6b6a0a8ba96d183b0d2104621"`);
    await queryRunner.query(`DROP TABLE "bot"`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TYPE "public"."user_roles_enum"`);
    await queryRunner.query(`DROP TABLE "inventory"`);
    await queryRunner.query(`DROP TABLE "inventory_item"`);
    await queryRunner.query(`DROP TABLE "item"`);
  }
}
