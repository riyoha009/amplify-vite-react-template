import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';

// Import the AI Assistant Lambda function
import { aiAssistant } from "./functions/ai-assistant/resource";

defineBackend({
  auth,
  data,
  aiAssistant
});
