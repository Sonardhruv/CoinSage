/**
 * Scenario Parser for Life Event Simulations
 * 
 * This module parses natural language user messages to extract scenario details
 * for the SimulatorAgent.
 */

/**
 * Parse scenario from user message
 * @param {string} message - User message
 * @returns {Object|null} Parsed scenario or null if no scenario detected
 */
function parseScenario(message) {
  const lowerMessage = message.toLowerCase();
  
  // Check for rerun last simulation
  if (lowerMessage.includes('rerun last simulation') || lowerMessage.includes('last simulation')) {
    return { type: 'rerun' };
  }
  
  // Job Loss scenarios
  if (lowerMessage.includes('lose my job') || lowerMessage.includes('job loss') || 
      lowerMessage.includes('unemployment') || lowerMessage.includes('layoff')) {
    const duration = extractDuration(lowerMessage);
    return {
      type: 'job_loss',
      name: 'Job Loss',
      description: `Simulate ${duration} months of unemployment`,
      impact: {
        incomeReduction: 1.0,
        duration: duration,
        emergencyFundNeeded: null // Will be calculated based on user income
      }
    };
  }
  
  // Medical Emergency scenarios
  if (lowerMessage.includes('medical') || lowerMessage.includes('hospital') || 
      lowerMessage.includes('surgery') || lowerMessage.includes('emergency')) {
    const cost = extractAmount(lowerMessage);
    return {
      type: 'medical_emergency',
      name: 'Medical Emergency',
      description: `Unexpected medical expense of $${cost.toLocaleString()}`,
      impact: {
        cost: cost,
        insuranceCoverage: 0.8,
        outOfPocket: cost * 0.2
      }
    };
  }
  
  // Bonus/Windfall scenarios
  if (lowerMessage.includes('bonus') || lowerMessage.includes('windfall') || 
      lowerMessage.includes('inheritance') || lowerMessage.includes('lottery') ||
      lowerMessage.includes('win') || lowerMessage.includes('winning')) {
    const amount = extractAmount(lowerMessage);
    return {
      type: 'bonus_windfall',
      name: 'Bonus Windfall',
      description: `Unexpected bonus or windfall of $${amount.toLocaleString()}`,
      impact: {
        amount: amount,
        taxRate: 0.25,
        netAmount: amount * 0.75
      }
    };
  }
  
  // Custom scenario
  if (lowerMessage.includes('simulate') || lowerMessage.includes('scenario')) {
    return {
      type: 'custom',
      name: 'Custom Scenario',
      description: message,
      impact: {
        description: 'Custom scenario analysis'
      }
    };
  }
  
  return null;
}

/**
 * Extract duration from message (e.g., "4 months", "6 months")
 * @param {string} message - Lowercase message
 * @returns {number} Duration in months
 */
function extractDuration(message) {
  const durationMatch = message.match(/(\d+)\s*(month|months|mo)/);
  if (durationMatch) {
    return parseInt(durationMatch[1]);
  }
  
  // Default to 3 months if no duration specified
  return 3;
}

/**
 * Extract amount from message (e.g., "$10k", "$5000", "10k")
 * @param {string} message - Lowercase message
 * @returns {number} Amount in dollars
 */
function extractAmount(message) {
  // Match patterns like "$10k", "$5000", "10k", "5000", "$10,000"
  const amountMatch = message.match(/\$?(\d+(?:,\d{3})*(?:\.\d+)?)(k|thousand|000)?/i);
  if (amountMatch) {
    let amount = parseFloat(amountMatch[1].replace(/,/g, ''));
    if (amountMatch[2] && (amountMatch[2].toLowerCase() === 'k' || amountMatch[2].toLowerCase() === 'thousand')) {
      amount *= 1000;
    }
    return amount;
  }
  
  // Default amounts based on scenario type
  if (message.includes('medical')) {
    return 5000;
  } else if (message.includes('bonus') || message.includes('windfall')) {
    return 10000;
  }
  
  return 5000; // Default fallback
}

module.exports = {
  parseScenario,
  extractDuration,
  extractAmount
};
