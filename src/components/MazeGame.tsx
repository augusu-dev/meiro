"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Trophy, Clock, Play, RotateCcw } from 'lucide-react';

// Maze Generator using Recursive Backtracking
// Ensures a perfect maze (no loops, one path between any two points)
const generateMaze = (width: number, height: number) => {
    // Initialize grid with walls
    const grid = Array(height).fill(null).map(() => Array(width).fill(1));

    // Directions: [dy, dx]
    const dirs = [
        [-2, 0], // Up
        [0, 2],  // Right
        [2, 0],  // Down
        [0, -2]  // Left
    ];

    const isValid = (y: number, x: number) => {
        return y > 0 && y < height - 1 && x > 0 && x < width - 1;
    };

    const carve = (y: number, x: number) => {
        grid[y][x] = 0; // 0 represents open path

        // Shuffle directions for randomized carving
        const shuffledDirs = dirs.sort(() => Math.random() - 0.5);

        for (const [dy, dx] of shuffledDirs) {
            const ny = y + dy;
            const nx = x + dx;

            if (isValid(ny, nx) && grid[ny][nx] === 1) {
                // Carve through the wall between current and next cell
                grid[y + dy / 2][x + dx / 2] = 0;
                carve(ny, nx);
            }
        }
    };

    // Start carving from top-left (1, 1)
    carve(1, 1);

    // Ensure start and end are open
    grid[1][1] = 0;
    grid[height - 2][width - 2] = 0;

    return grid;
};

type GameState = 'start' | 'playing' | 'animating' | 'won' | 'gameover';

interface Position {
    x: number;
    y: number;
}

export default function MazeGame() {
    const MAZE_WIDTH = 35; // Must be odd
    const MAZE_HEIGHT = 35; // Must be odd
    const TIME_LIMIT = 180; // 3 minutes in seconds

    const [maze, setMaze] = useState<number[][]>([]);
    const [visibleRows, setVisibleRows] = useState(0);
    const [playerPos, setPlayerPos] = useState<Position>({ x: 1, y: 1 });
    const [gameState, setGameState] = useState<GameState>('start');
    const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
    const [score, setScore] = useState(0);

    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // Initialize game
    const initGame = useCallback(() => {
        const newMaze = generateMaze(MAZE_WIDTH, MAZE_HEIGHT);
        setMaze(newMaze);
        setPlayerPos({ x: 1, y: 1 });
        setVisibleRows(0);
        setGameState('animating');
        setTimeLeft(TIME_LIMIT);

        if (timerRef.current) clearInterval(timerRef.current);
    }, []);

    // Handle initial mount
    useEffect(() => {
        initGame();
    }, [initGame]);

    // Handle animation (Top to bottom reveal)
    useEffect(() => {
        if (gameState !== 'animating') return;

        const animationInterval = setInterval(() => {
            setVisibleRows(prev => {
                if (prev >= MAZE_HEIGHT) {
                    clearInterval(animationInterval);
                    setGameState('playing');
                    return prev;
                }
                return prev + 1;
            });
        }, 50); // Speed of reveal

        return () => clearInterval(animationInterval);
    }, [gameState]);

    // Handle Timer
    useEffect(() => {
        if (gameState === 'playing') {
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current!);
                        setGameState('gameover');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [gameState]);

    // Handle Player Movement
    useEffect(() => {
        if (gameState !== 'playing') return;

        const handleKeyDown = (e: KeyboardEvent) => {
            // Prevent default scrolling for arrow keys
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
            }

            setPlayerPos(prev => {
                const newPos = { ...prev };

                switch (e.key) {
                    case 'ArrowUp':
                        if (prev.y > 0 && maze[prev.y - 1][prev.x] === 0) newPos.y--;
                        break;
                    case 'ArrowDown':
                        if (prev.y < MAZE_HEIGHT - 1 && maze[prev.y + 1][prev.x] === 0) newPos.y++;
                        break;
                    case 'ArrowLeft':
                        if (prev.x > 0 && maze[prev.y][prev.x - 1] === 0) newPos.x--;
                        break;
                    case 'ArrowRight':
                        if (prev.x < MAZE_WIDTH - 1 && maze[prev.y][prev.x + 1] === 0) newPos.x++;
                        break;
                    default:
                        return prev;
                }

                // Check win condition
                if (newPos.x === MAZE_WIDTH - 2 && newPos.y === MAZE_HEIGHT - 2) {
                    setGameState('won');
                    if (timerRef.current) clearInterval(timerRef.current);
                    setScore(prev => prev + 1);
                }

                return newPos;
            });
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [gameState, maze]);

    // Format time (MM:SS)
    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-950 text-neutral-100 p-4 font-sans selection:bg-cyan-500/30">

            {/* Header Info */}
            <div className="flex items-center justify-between w-full max-w-2xl mb-6 px-4 py-3 bg-neutral-900/50 rounded-2xl border border-neutral-800 shadow-xl backdrop-blur-sm">
                <div className="flex items-center space-x-2">
                    <Trophy className="w-5 h-5 text-yellow-500" />
                    <span className="text-lg font-bold tracking-wider">{score} WINS</span>
                </div>

                <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 tracking-widest hidden sm:block">
                    MEIRO
                </h1>

                <div className="flex items-center space-x-2">
                    <Clock className={`w-5 h-5 ${timeLeft < 30 ? 'text-rose-500 animate-pulse' : 'text-cyan-500'}`} />
                    <span className={`text-xl font-mono font-bold w-16 text-right ${timeLeft < 30 ? 'text-rose-500' : 'text-neutral-200'}`}>
                        {formatTime(timeLeft)}
                    </span>
                </div>
            </div>

            {/* Game Board Container */}
            <div className="relative p-3 bg-neutral-900 rounded-xl border border-neutral-800 shadow-2xl">

                {/* The Grid */}
                <div
                    className="grid bg-neutral-950 border border-neutral-800"
                    style={{
                        gridTemplateColumns: `repeat(${MAZE_WIDTH}, minmax(0, 1fr))`,
                        width: 'min(90vw, 70vh)',
                        height: 'min(90vw, 70vh)'
                    }}
                >
                    {maze.map((row, y) => (
                        row.map((cell, x) => {
                            // Cell states
                            const isWall = cell === 1;
                            const isPlayer = playerPos.x === x && playerPos.y === y && gameState === 'playing';
                            const isGoal = x === MAZE_WIDTH - 2 && y === MAZE_HEIGHT - 2;
                            const isStart = x === 1 && y === 1;

                            // Animation state: is this row currently revealed?
                            const isVisible = y < visibleRows;

                            // Determine classes based on state
                            let cellClasses = "w-full h-full transition-all duration-300 ease-out";

                            if (!isVisible) {
                                // Unrevealed state (looks like an empty grid or solid dark)
                                cellClasses += " bg-neutral-950 opacity-0 scale-95";
                            } else {
                                cellClasses += " opacity-100 scale-100";

                                if (isWall) {
                                    // Muted wall styling similar to the reference image, made borders pop a bit more.
                                    cellClasses += " bg-neutral-800/90 border border-neutral-900/50";
                                } else if (isPlayer) {
                                    // Glowing player
                                    cellClasses += " bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,1)] relative z-10 scale-75 rounded-sm";
                                } else if (isGoal) {
                                    // Glowing goal
                                    cellClasses += " bg-green-500/80 shadow-[0_0_12px_rgba(34,197,94,0.8)] animate-pulse scale-75 rounded-sm";
                                } else if (isStart) {
                                    cellClasses += " bg-cyan-900/40";
                                } else {
                                    // Open path
                                    cellClasses += " bg-neutral-950";
                                }
                            }

                            return (
                                <div
                                    key={`${x}-${y}`}
                                    className={cellClasses}
                                />
                            );
                        })
                    ))}
                </div>

                {/* Overlays for Game States */}
                {gameState === 'won' && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-neutral-950/80 backdrop-blur-sm rounded-xl animate-in fade-in duration-500">
                        <h2 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-br from-green-400 to-emerald-600 mb-6 drop-shadow-lg">
                            CLEARED!
                        </h2>
                        <button
                            onClick={initGame}
                            className="group flex items-center space-x-2 px-6 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-100 rounded-full transition-all hover:scale-105 active:scale-95 border border-neutral-700 hover:border-neutral-500"
                        >
                            <Play className="w-5 h-5 group-hover:text-green-400 transition-colors" />
                            <span className="font-bold tracking-wider">NEXT STAGE</span>
                        </button>
                    </div>
                )}

                {gameState === 'gameover' && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-neutral-950/90 backdrop-blur-md rounded-xl animate-in fade-in zoom-in-95 duration-500">
                        <h2 className="text-4xl md:text-6xl font-black text-rose-500 tracking-widest mb-2 drop-shadow-[0_0_15px_rgba(244,63,94,0.5)]">
                            TIME UP
                        </h2>
                        <p className="text-neutral-400 mb-8 font-medium">The maze consumed you...</p>
                        <button
                            onClick={() => {
                                setScore(0);
                                initGame();
                            }}
                            className="group flex items-center space-x-2 px-6 py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-full transition-all hover:scale-105 active:scale-95 border border-rose-500/30 hover:border-rose-500/60"
                        >
                            <RotateCcw className="w-5 h-5" />
                            <span className="font-bold tracking-wider">TRY AGAIN</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Instructions */}
            <p className="mt-8 text-neutral-500 font-medium text-sm tracking-wide text-center">
                Use <kbd className="px-2 py-1 mx-1 bg-neutral-800 rounded border border-neutral-700 text-neutral-300 font-sans">↑</kbd>
                <kbd className="px-2 py-1 mx-1 bg-neutral-800 rounded border border-neutral-700 text-neutral-300 font-sans">↓</kbd>
                <kbd className="px-2 py-1 mx-1 bg-neutral-800 rounded border border-neutral-700 text-neutral-300 font-sans">←</kbd>
                <kbd className="px-2 py-1 mx-1 bg-neutral-800 rounded border border-neutral-700 text-neutral-300 font-sans">→</kbd> to navigate to the bottom right
            </p>

        </div>
    );
}
