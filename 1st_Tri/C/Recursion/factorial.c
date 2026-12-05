#include <stdio.h>

int fac(int);

int main(){
    int num;
    printf("Enter a Number for factorail: ");
    scanf("%d", &num);
    printf("factoriaal of %d is %d", num , fac(num));
};

int fac(int value){
    if(value==0){
        return 1;
    };
    return (value*fac(value-1));
};