#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define SIZE 4
#define MAX_ATTEMPTS 15

void initialize(char board[SIZE][SIZE], char symbols[]) {
    int index = 0;
    for (int i = 0; i < SIZE; i++) {
        for (int j = 0; j < SIZE; j++) {
            board[i][j] = symbols[index];
            index++;
            if (index == 8) index = 0;
        }
    }
}

void shuffle(char board[SIZE][SIZE]) {
    srand(time(NULL));
    for (int i = 0; i < SIZE; i++) {
        for (int j = 0; j < SIZE; j++) {
            int row = rand() % SIZE;
            int col = rand() % SIZE;
            char temp = board[i][j];
            board[i][j] = board[row][col];
            board[row][col] = temp;
        }
    }
}

void printBoard(char board[SIZE][SIZE], int revealed[SIZE][SIZE]) {
    printf("\n   ");
    for (int i = 0; i < SIZE; i++) printf("%2d ", i + 1);
    printf("\n");

    for (int i = 0; i < SIZE; i++) {
        printf("%2d ", i + 1);
        for (int j = 0; j < SIZE; j++) {
            if (revealed[i][j])
                printf(" %c ", board[i][j]);
            else
                printf("[$]");
        }
        printf("\n");
    }
}

void showInstructions() {
    printf("\n--- Instructions ---\n");
    printf("1. This is a memory matching game.\n");
    printf("2. There are 16 cards arranged in a 4x4 grid.\n");
    printf("3. You will input two coordinates each turn to flip cards.\n");
    printf("4. If the cards match, they stay revealed.\n");
    printf("5. The goal is to find all 8 pairs with as few tries as possible.\n");
    printf("6. You have a maximum of %d attempts to win.\n", MAX_ATTEMPTS);
    printf("--------------------\n");
}

void playGame() {
    char board[SIZE][SIZE];
    int revealed[SIZE][SIZE] = {0};
    int matched[SIZE][SIZE] = {0}; 
    char symbols[8] = {'A','B','C','D','E','F','G','H'};
    char matchedPairs[8];
    int matchIndex = 0;

    char history[MAX_ATTEMPTS][2][2];

    int pairsFound = 0;
    int attempts = 0;

    int x1, y1, x2, y2;

    initialize(board, symbols);
    shuffle(board);

    time_t startTime = time(NULL);

    while (pairsFound < (SIZE * SIZE) / 2 && attempts < MAX_ATTEMPTS) {
        printBoard(board, revealed);

        // First card
        while (1) {
            printf("Enter first card row and column (e.g. 1 2): ");
            if (scanf("%d %d", &x1, &y1) != 2 || x1 < 1 || x1 > SIZE || y1 < 1 || y1 > SIZE || revealed[x1-1][y1-1]) {
                printf("Invalid input. Try again.\n");
                while (getchar() != '\n');
                continue;
            }
            break;
        }
        x1--; y1--;
        revealed[x1][y1] = 1;
        printBoard(board, revealed);

        // Second card
        while (1) {
            printf("Enter second card row and column: ");
            if (scanf("%d %d", &x2, &y2) != 2 || x2 < 1 || x2 > SIZE || y2 < 1 || y2 > SIZE || revealed[x2-1][y2-1] || (x1 == x2 && y1 == y2)) {
                printf("Invalid input. Try again.\n");
                while (getchar() != '\n');
                continue;
            }
            break;
        }
        x2--; y2--;
        revealed[x2][y2] = 1;
        printBoard(board, revealed);

        attempts++;

        // history
        history[attempts - 1][0][0] = board[x1][y1];
        history[attempts - 1][0][1] = (char)((x1 + 1) * 10 + (y1 + 1));
        history[attempts - 1][1][0] = board[x2][y2];
        history[attempts - 1][1][1] = (char)((x2 + 1) * 10 + (y2 + 1));

        if (board[x1][y1] == board[x2][y2]) {
            printf("Match found!\n");
            matched[x1][y1] = 1;
            matched[x2][y2] = 1;
            matchedPairs[matchIndex++] = board[x1][y1];
            pairsFound++;
        } else {
            printf("No match. Try again.\n");
            revealed[x1][y1] = 0;
            revealed[x2][y2] = 0;
        }

        float progress = (float)pairsFound / ((SIZE * SIZE) / 2) * 100;
        printf("Progress: %.2f%%\n", progress);
        printf("Attempts left: %d\n", MAX_ATTEMPTS - attempts);
    }

    time_t endTime = time(NULL);

    if (pairsFound == (SIZE * SIZE) / 2) {
        printf("🎉 Congratulations! You found all pairs!\n");
        printf("Total attempts: %d\n", attempts);
    } else {
        printf("❌ Game Over! You've used all %d attempts.\n", MAX_ATTEMPTS);
    }

    // Show matched pairs
    if (matchIndex > 0) {
        printf("Matched Pairs: ");
        for (int i = 0; i < matchIndex; i++) {
            printf("%c ", matchedPairs[i]);
        }
        printf("\n");
    }

    // Show history
    printf("\n--- Move History (Symbol @ Position) ---\n");
    for (int i = 0; i < attempts; i++) {
        int pos1 = (int)history[i][0][1];
        int pos2 = (int)history[i][1][1];
        printf("Move %d: %c@(%d,%d) and %c@(%d,%d)\n", i + 1,
               history[i][0][0], pos1 / 10, pos1 % 10,
               history[i][1][0], pos2 / 10, pos2 % 10);
    }

    printf("Time taken: %ld seconds\n", endTime - startTime);
}

int main() {
    int choice;
    char playAgain;

    do {
        printf("\n--- Memory Game Menu ---\n");
        printf("1. Play Game\n");
        printf("2. Instructions\n");
        printf("3. Exit\n");
        printf("Choose an option: ");
        scanf("%d", &choice);
        while (getchar() != '\n');

        switch (choice) {
            case 1:
                playGame();
                break;
            case 2:
                showInstructions();
                break;
            case 3:
                printf("Goodbye!\n");
                return 0;
            default:
                printf("Invalid choice. Try again.\n");
        }

        printf("\nWould you like to play again? (y/n): ");
        scanf(" %c", &playAgain);
        while (getchar() != '\n');

    } while (playAgain == 'y' || playAgain == 'Y');

    printf("Thanks for playing!\n");
    return 0;
}
