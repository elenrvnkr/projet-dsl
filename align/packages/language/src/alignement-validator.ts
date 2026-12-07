import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type { AlignementAstType, Person } from './generated/ast.js';
import type { AlignementServices } from './alignement-module.js';

/**
 * Register custom validation checks.
 */
export function registerValidationChecks(services: AlignementServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.AlignementValidator;
    const checks: ValidationChecks<AlignementAstType> = {
        Person: validator.checkPersonStartsWithCapital
    };
    registry.register(checks, validator);
}

/**
 * Implementation of custom validations.
 */
export class AlignementValidator {

    checkPersonStartsWithCapital(person: Person, accept: ValidationAcceptor): void {
        if (person.name) {
            const firstChar = person.name.substring(0, 1);
            if (firstChar.toUpperCase() !== firstChar) {
                accept('warning', 'Person name should start with a capital.', { node: person, property: 'name' });
            }
        }
    }

}
