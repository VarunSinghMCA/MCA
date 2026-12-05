#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h> // for sleep()

#define SIZE 4
#define MAX_ATTEMPTS 15

// Recursive countdown before the game starts
void countdown(int seconds) {
    if (seconds == 0) {
        printf("Go!\n\n");
        return;
    }
    printf("%d...\n", seconds);
    sleep(1);
    countdown(seconds - 1);
}

// Initialize board with symbols
void initialize(char *board, char symbols[]) {
    int index = 0;
    for (int i = 0; i < SIZE; i++) {
        for (int j = 0; j < SIZE; j++) {
            *(board + i * SIZE + j) = symbols[index];
            index++;
            if (index == 8) index = 0;
        }
    }
}

// Shuffle the board randomly
void shuffle(char *board) {
    printf("Shuffling the board...\n");
    printf("pinter -> %p\n", board);

    srand(time(NULL));
    for (int i = 0; i < SIZE; i++) {
        for (int j = 0; j < SIZE; j++) {
            int row = rand() % SIZE;
            int col = rand() % SIZE;
            char temp = *(board + i * SIZE + j);
            *(board + i * SIZE + j) = *(board + row * SIZE + col);
            *(board + row * SIZE + col) = temp;
        }
    }
}

// Print the board with revealed status
void printBoard(char *board, int *revealed) {
    printf("\n   ");
    for (int i = 0; i < SIZE; i++) printf("%2d ", i + 1);
    printf("\n");

    for (int i = 0; i < SIZE; i++) {
        printf("%2d ", i + 1);
        for (int j = 0; j < SIZE; j++) {
            if (*(revealed + i * SIZE + j))
                printf(" %c ", *(board + i * SIZE + j));
            else
                printf("[$]");
        }
        printf("\n");
    }
}

// pairs matched
int allPairsMatched(int *matched, int row, int col) {
    if (row == SIZE) return 1;
    if (col == SIZE) return allPairsMatched(matched, row + 1, 0);
    if (*(matched + row * SIZE + col) == 0) return 0;
    return allPairsMatched(matched, row, col + 1);
}

// game instructions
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

// card input
void getCardInput(int *x, int *y, int *revealed) {
    while (1) {
        printf("Enter card row and column (e.g. 1 2): ");
        if (scanf("%d %d", x, y) != 2 || *x < 1 || *x > SIZE || *y < 1 || *y > SIZE ||
            *(revealed + (*x - 1) * SIZE + (*y - 1))) {
            printf("Invalid input. Try again.\n");
            while (getchar() != '\n');
            continue;
        }
        break;
    }
     (*x)--; (*y)--;
}

void playGame() {
    char board[SIZE][SIZE];
    int revealed[SIZE][SIZE] = {0};
    int matched[SIZE][SIZE] = {0};
    char symbols[8] = {'A','B','C','D','E','F','G','H'};

    char *matchedPairs = (char *)malloc(sizeof(char) * 8);
    if (!matchedPairs) {
        printf("Memory allocation failed!\n");
        exit(1);
    }
    int matchIndex = 0;

    char history[MAX_ATTEMPTS][2][2];
    int pairsFound = 0;
    int attempts = 0;

    initialize(&board[0][0], symbols);
    shuffle(&board[0][0]);

    printf("Get ready! Game starts in...\n");
    countdown(3);

    time_t startTime = time(NULL);

    while (!allPairsMatched(&matched[0][0], 0, 0) && attempts < MAX_ATTEMPTS) {
        printBoard(&board[0][0], &revealed[0][0]);

        int x1, y1, x2, y2;
        printf("\nFirst card:\n");
        getCardInput(&x1, &y1, &revealed[0][0]);
        revealed[x1][y1] = 1;
        printBoard(&board[0][0], &revealed[0][0]);

        printf("\nSecond card:\n");
        getCardInput(&x2, &y2, &revealed[0][0]);
        revealed[x2][y2] = 1;
        printBoard(&board[0][0], &revealed[0][0]);

        attempts++;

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

    if (allPairsMatched(&matched[0][0], 0, 0)) {
        printf("🎉 Congratulations! You found all pairs!\n");
        printf("Total attempts: %d\n", attempts);
    } else {
        printf("Game Over! You've used all %d attempts.\n", MAX_ATTEMPTS);
    }

    if (matchIndex > 0) {
        printf("Matched Pairs: ");
        for (int i = 0; i < matchIndex; i++) {
            printf("%c ", matchedPairs[i]);
        }
        printf("\n");
    }

    printf("\n--- Move History (Symbol @ Position) ---\n");
    for (int i = 0; i < attempts; i++) {
        int pos1 = (int)history[i][0][1];
        int pos2 = (int)history[i][1][1];
        printf("Move %d: %c@(%d,%d) and %c@(%d,%d)\n", i + 1,
               history[i][0][0], pos1 / 10, pos1 % 10,
               history[i][1][0], pos2 / 10, pos2 % 10);
    }

    printf("Time taken: %ld seconds\n", endTime - startTime);

    free(matchedPairs);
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
