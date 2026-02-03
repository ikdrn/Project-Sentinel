/**
 * LangChain AI Agent for Task Optimization
 * Analyzes task dependencies and suggests optimal scheduling
 */

const { ChatOpenAI } = require('@langchain/openai');
const { PromptTemplate } = require('langchain/prompts');
const { LLMChain } = require('langchain/chains');
const { logger } = require('../utils/logger');

// Initialize LangChain LLM
const model = new ChatOpenAI({
  modelName: 'gpt-3.5-turbo',
  temperature: 0.7,
  openAIApiKey: process.env.OPENAI_API_KEY
});

// Task optimization prompt
const optimizationPrompt = PromptTemplate.fromTemplate(`
You are an AI project management assistant specialized in task scheduling optimization.

Given the following task information:
- Title: {title}
- Priority: {priority}
- Estimated Hours: {estimatedHours}
- Dependencies: {dependencies}

Analyze the task and provide:
1. Suggested start date based on dependencies
2. Risk factors that might cause delays
3. Resource allocation recommendations

Provide your response in JSON format:
{{
  "suggestedStartDate": "ISO date string",
  "riskFactors": ["risk1", "risk2"],
  "recommendations": ["recommendation1", "recommendation2"]
}}
`);

const optimizationChain = new LLMChain({
  llm: model,
  prompt: optimizationPrompt
});

/**
 * Process newly created task
 */
const processTaskCreated = async (taskData) => {
  try {
    logger.info(`AI Agent processing new task: ${taskData.title} (ID: ${taskData.id})`);

    // For now, log the analysis (in production, this would query DB for dependencies)
    const analysis = await optimizationChain.call({
      title: taskData.title || 'Untitled Task',
      priority: taskData.priority || 'medium',
      estimatedHours: taskData.estimated_hours || 'not specified',
      dependencies: JSON.stringify([]) // Would fetch from DB
    });

    logger.info('Task optimization analysis completed', {
      taskId: taskData.id,
      analysis: analysis.text
    });

    // In production: Update task with AI suggestions
    return analysis;
  } catch (error) {
    logger.error('Error in task optimization:', error);
  }
};

/**
 * Process task updates
 */
const processTaskUpdated = async (taskData) => {
  try {
    if (taskData.status === 'completed') {
      logger.info(`Task completed: ${taskData.id}`);
      // Trigger dependent task notifications
    } else if (taskData.status === 'blocked') {
      logger.warn(`Task blocked: ${taskData.id} - triggering escalation`);
      // AI agent could suggest unblocking strategies
    }
  } catch (error) {
    logger.error('Error processing task update:', error);
  }
};

module.exports = {
  processTaskCreated,
  processTaskUpdated
};
