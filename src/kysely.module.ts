import type { DynamicModule, Provider } from "@nestjs/common";
import { Module } from "@nestjs/common";
import type { Kysely } from "kysely";

import { getKyselyCleanupToken, getKyselyOptionsToken, getKyselyToken } from "./constants";
import { createKyselyFromOptions } from "./kysely.factory";
import type { KyselyDatabaseShape, KyselyModuleAsyncOptions, KyselyModuleOptions } from "./types";

@Module({})
export class KyselyModule {
  public static forRoot<DB extends KyselyDatabaseShape = KyselyDatabaseShape>(
    options: KyselyModuleOptions
  ): DynamicModule {
    const name = options.name;
    const providers = KyselyModule.createProviders<DB>(
      { provide: getKyselyOptionsToken(name), useValue: options },
      name
    );

    return {
      module: KyselyModule,
      global: options.isGlobal ?? false,
      providers,
      exports: [getKyselyToken(name)]
    };
  }

  public static forRootAsync<
    DB extends KyselyDatabaseShape = KyselyDatabaseShape,
    FactoryArgs extends readonly unknown[] = readonly unknown[]
  >(
    options: KyselyModuleAsyncOptions<FactoryArgs>
  ): DynamicModule {
    const name = options.name;
    const optionsToken = getKyselyOptionsToken(name);
    const optionsProvider: Provider = {
      provide: optionsToken,
      inject: [...(options.inject ?? [])],
      useFactory: async (...args: FactoryArgs): Promise<KyselyModuleOptions> => {
        const resolvedOptions = await options.useFactory(...args);
        const resolvedName = name ?? resolvedOptions.name;
        return resolvedName ? { ...resolvedOptions, name: resolvedName } : resolvedOptions;
      }
    };

    const providers = KyselyModule.createProviders<DB>(optionsProvider, name);
    const moduleDefinition: DynamicModule = {
      module: KyselyModule,
      global: options.isGlobal ?? false,
      providers,
      exports: [getKyselyToken(name)]
    };

    if (options.imports) {
      moduleDefinition.imports = options.imports;
    }

    return moduleDefinition;
  }

  private static createProviders<DB extends KyselyDatabaseShape = KyselyDatabaseShape>(
    optionsProvider: Provider,
    name?: string
  ): Provider[] {
    const dbToken = getKyselyToken(name);
    const optionsToken = getKyselyOptionsToken(name);
    const cleanupToken = getKyselyCleanupToken(name);

    const dbProvider: Provider = {
      provide: dbToken,
      inject: [optionsToken],
      useFactory: async (options: KyselyModuleOptions): Promise<Kysely<DB>> =>
        createKyselyFromOptions<DB>(options)
    };

    const cleanupProvider: Provider = {
      provide: cleanupToken,
      inject: [dbToken],
      useFactory: (db: Kysely<DB>): { onModuleDestroy: () => Promise<void> } => ({
        onModuleDestroy: async (): Promise<void> => {
          await db.destroy();
        }
      })
    };

    return [optionsProvider, dbProvider, cleanupProvider];
  }
}
