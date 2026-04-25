import { issueHandlers } from './issues';
import { projectHandlers } from './projects';
import { viewHandlers } from './views';

export const handlers = [...projectHandlers, ...issueHandlers, ...viewHandlers];
