export const DEFAULT_KYSELY_TOKEN = "KYSELY_DEFAULT_INSTANCE";

export const getKyselyToken = (name?: string): string => {
  if (!name) {
    return DEFAULT_KYSELY_TOKEN;
  }

  return `KYSELY_INSTANCE_${name}`;
};

export const getKyselyOptionsToken = (name?: string): string =>
  name ? `KYSELY_OPTIONS_${name}` : "KYSELY_OPTIONS";

export const getKyselyCleanupToken = (name?: string): string =>
  name ? `KYSELY_CLEANUP_${name}` : "KYSELY_CLEANUP";
