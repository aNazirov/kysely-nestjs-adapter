import { Inject } from "@nestjs/common";

import { getKyselyToken } from "./constants";

export const InjectKysely = (name?: string): ReturnType<typeof Inject> => Inject(getKyselyToken(name));
