import type { ValidationChecks } from 'langium';
import type { AlignAstType } from './generated/ast.js';
import type { AlignServices } from './align-module.js';

/**
 * Register custom validation checks.
 */
export function registerValidationChecks(services: AlignServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.AlignValidator;
    const checks: ValidationChecks<AlignAstType> = {
    };
    registry.register(checks, validator);
}

/**
 * Implementation of custom validations.
 */
export class AlignValidator {

}
