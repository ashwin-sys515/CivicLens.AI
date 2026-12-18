import { RemoteRepository } from './implementations/RemoteRepository';
import { LocalRepository } from './implementations/LocalRepository';
import { SeedRepository } from './implementations/SeedRepository';
import { DataRepository } from './DataRepository';

const remote = new RemoteRepository();
const local = new LocalRepository();
const seed = new SeedRepository();

export const repository = new DataRepository(remote, local, seed);
