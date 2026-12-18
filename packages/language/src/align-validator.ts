import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type { AlignAstType } from './generated/ast.js';
import type { AlignServices } from './align-module.js';
import type { Game } from './generated/ast.js';
import { RectShape, SquareShape } from './generated/ast.js';


/**
 * Register custom validation checks.
 */
export function registerValidationChecks(services: AlignServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.AlignValidator;
    const checks: ValidationChecks<AlignAstType> = {
        Game: [
            validator.checkNumberPlayers,
            validator.checkBoardShape,
            validator.checkBoardSize,
            validator.checkWinConditionLength,
            validator.checkWinConditionLengthLessThanBoardSize,
            validator.checkWinConditionContradiction,
            validator.checkWinConditionLengthLessThanLifetimeKeepLast,
            validator.checkWrapAndPlacementMode
        ]
    };
    registry.register(checks, validator);
}

/**
 * Implementation of custom validations.
 */
export class AlignValidator {

    // Players need to be at least 2
    checkNumberPlayers(game: Game, accept: ValidationAcceptor): void {
        if (game.players !== undefined && game.players < 2) {
            accept('error', 'A game needs at least two players.', { node: game, property: 'players' });
        }
    }

    // A board needs to have a shape
    checkBoardShape(game: Game, accept: ValidationAcceptor): void {
        if (game.board !== undefined && game.board.shape === undefined) {
            accept('error', 'A board needs to have a shape.', { node: game.board, property: 'shape' });
        }
    }

    // A board needs to have a size > 0 : if it's a square, we check that size > 0 and if it's a rectangle, we cgheck that width > 0 and height > 0
    checkBoardSize(game: Game, accept: ValidationAcceptor): void {
        const shape = game.board?.shape;
        if (shape === undefined) {
            return;
        }

        if (shape.$type === SquareShape.$type && shape.size <= 0) {
            accept('error', 'A board needs to have a size greater than 0.', {
                node: shape,
                property: 'size'
            });
        }

        if (shape.$type === RectShape.$type && (shape.width <= 0 || shape.height <= 0)) {
            if (shape.width <= 0) {
                accept('error', 'A board needs to have a width greater than 0.', {
                    node: shape,
                    property: 'width'
                });
            }
            if (shape.height <= 0) {
                accept('error', 'A board needs to have a height greater than 0.', {
                    node: shape,
                    property: 'height'
                });
            }
        }
    }

    // a win condition needs to have a length greater than 0
    checkWinConditionLength(game: Game, accept: ValidationAcceptor): void {
        if (game.rules !== undefined) {
            for (const rule of game.rules) {
                if (rule.length !== undefined && rule.length <= 0) {
                    accept('error', 'A win condition needs to have a length greater than 0.', {
                        node: rule,
                        property: 'length'
                    });
                }
            }
        }
    }

    // a win condition needs to have a length less than or equal to the board size
    checkWinConditionLengthLessThanBoardSize(game: Game, accept: ValidationAcceptor): void {
        const shape = game.board?.shape;
        if (shape === undefined) {
            return;
        }

        const boardSize = shape.$type === SquareShape.$type ? shape.size : shape.$type === RectShape.$type ? Math.min(shape.width, shape.height) : 0;

        if (game.rules !== undefined) {
            for (const rule of game.rules) {
                if (rule.length !== undefined && rule.length > boardSize) {
                    accept('error', 'A win condition needs to have a length less than or equal to the board size.', {
                        node: rule,
                        property: 'length'
                    });
                }
            }
        }
    }

    // two win condition needs to not contradict each other: if a win condition has a length of 3 and there's a lose condition with a length of 3, it's a contradiction
    checkWinConditionContradiction(game: Game, accept: ValidationAcceptor): void {
        if (game.rules !== undefined) {
            const winConditions = game.rules.filter(rule => rule.outcome === 'win');
            const loseConditions = game.rules.filter(rule => rule.outcome === 'lose');

            for (const winCondition of winConditions) {
                for (const loseCondition of loseConditions) {
                    if (winCondition.length === loseCondition.length) {
                        accept('error', 'A win condition cannot contradict a lose condition.', {
                            node: winCondition,
                            property: 'length'
                        });
                        accept('error', 'A lose condition cannot contradict a win condition.', {
                            node: loseCondition,
                            property: 'length'
                        });
                    }
                }
            }
        }
    }

    // a win condition needs to be smaller or equal to the lifetime keepLast value if it exists
    checkWinConditionLengthLessThanLifetimeKeepLast(game: Game, accept: ValidationAcceptor): void {
        if (game.lifetime !== undefined && game.lifetime.keepLast !== undefined) {
            const keepLast = game.lifetime.keepLast;
            if (game.rules !== undefined) {
                for (const rule of game.rules) {
                    if (rule.length !== undefined && rule.length > keepLast) {
                        accept('error', 'A win condition needs to have a length less than or equal to the lifetime keepLast value.', {
                            node: rule,
                            property: 'length'
                        });
                    }
                }
            }
        }
    }

    // a game can not have both a vertical wrap and a gravity placement mode
    checkWrapAndPlacementMode(game: Game, accept: ValidationAcceptor): void {
        if (game.placement !== undefined && game.placement.mode !== undefined && game.placement.mode === 'gravity' && game.board !== undefined && game.board.wrap !== undefined && game.board.wrap === 'vertical') {
            accept('error', 'A game cannot have both a vertical wrap and a gravity placement mode.', {
                node: game,
                property: 'placement'
            });
        }
    }
}
