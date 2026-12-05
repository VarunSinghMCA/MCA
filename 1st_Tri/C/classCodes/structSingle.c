#include <stdio.h>
#include <stdlib.h>

struct Student {
    char name[50];
    int age;
    int marks;
    char rollNo[15];
};

int main() {
    struct Student student;

    // Clear the structure
    student = (struct Student){0};

    // Input student details
    printf("Enter student name: ");
    fgets(student.name, sizeof(student.name), stdin);
    
    printf("Enter student age: ");
    scanf("%d", &student.age);
    
    printf("Enter student marks: ");
    scanf("%d", &student.marks);
    
    printf("Enter student roll number: ");
    scanf("%s", student.rollNo);

    // Display student details
    printf("\n--- Student Details ---\n");
    printf("Name: %s", student.name);
    printf("Age: %d\n", student.age);
    printf("Marks: %d\n", student.marks);
    printf("Roll Number: %s\n", student.rollNo);

    return 0;
}

