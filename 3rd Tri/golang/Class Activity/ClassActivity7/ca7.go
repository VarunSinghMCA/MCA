package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

const fileName = "apikeys.json"

type Developer struct {
	Name      string `json:"name"`
	Email     string `json:"email"`
	APIHash   string `json:"api_hash"`
	CreatedAt string `json:"created_at"`
}

var developers []Developer

func main() {

	loadDevelopers()

	reader := bufio.NewReader(os.Stdin)

	for {
		fmt.Println()
		fmt.Println("1. Register Developer")
		fmt.Println("2. Verify API Key")
		fmt.Println("3. List Developers")
		fmt.Println("4. Exit")
		fmt.Print("\nChoose option: ")

		choice, _ := reader.ReadString('\n')
		choice = strings.TrimSpace(choice)

		switch choice {

		case "1":
			registerDeveloper(reader)

		case "2":
			verifyAPIKey(reader)

		case "3":
			listDevelopers()

		case "4":
			fmt.Println("Exiting...")
			return

		default:
			fmt.Println("Invalid option.")
		}
	}
}

func loadDevelopers() {

	if _, err := os.Stat(fileName); os.IsNotExist(err) {

		file, err := os.Create(fileName)
		if err != nil {
			fmt.Println("Error creating file:", err)
			os.Exit(1)
		}

		file.Write([]byte("[]"))
		file.Close()
		developers = []Developer{}
		return
	}

	data, err := os.ReadFile(fileName)
	if err != nil {
		fmt.Println("Error reading file:", err)
		os.Exit(1)
	}

	err = json.Unmarshal(data, &developers)
	if err != nil {
		fmt.Println("Warning: apikeys.json is corrupted. Starting with empty registry.")
		developers = []Developer{}
	}
}

func saveDevelopers() {

	data, err := json.MarshalIndent(developers, "", "  ")
	if err != nil {
		fmt.Println("Error encoding JSON:", err)
		return
	}

	err = os.WriteFile(fileName, data, 0644)
	if err != nil {
		fmt.Println("Error writing file:", err)
	}
}

func registerDeveloper(reader *bufio.Reader) {

	fmt.Print("\nEnter developer name: ")
	name, _ := reader.ReadString('\n')
	name = strings.TrimSpace(name)

	fmt.Print("Enter email: ")
	email, _ := reader.ReadString('\n')
	email = strings.TrimSpace(email)

	for _, dev := range developers {
		if dev.Email == email {
			fmt.Println("Email already registered.")
			return
		}
	}

	fmt.Print("Enter API key: ")
	apiKey, _ := reader.ReadString('\n')
	apiKey = strings.TrimSpace(apiKey)

	hash, err := bcrypt.GenerateFromPassword([]byte(apiKey), bcrypt.DefaultCost)
	if err != nil {
		fmt.Println("Error hashing API key:", err)
		return
	}

	newDev := Developer{
		Name:      name,
		Email:     email,
		APIHash:   string(hash),
		CreatedAt: time.Now().UTC().Format(time.RFC3339),
	}

	developers = append(developers, newDev)

	saveDevelopers()

	fmt.Println("\nDeveloper registered successfully.")
}

func verifyAPIKey(reader *bufio.Reader) {

	fmt.Print("\nEnter email: ")
	email, _ := reader.ReadString('\n')
	email = strings.TrimSpace(email)

	fmt.Print("Enter API key: ")
	apiKey, _ := reader.ReadString('\n')
	apiKey = strings.TrimSpace(apiKey)

	for _, dev := range developers {

		if dev.Email == email {

			err := bcrypt.CompareHashAndPassword(
				[]byte(dev.APIHash),
				[]byte(apiKey),
			)

			if err != nil {
				fmt.Println("Invalid API key.")
			} else {
				fmt.Println("API key verified. Access granted.")
			}
			return
		}
	}

	fmt.Println("Invalid API key.")
}

func listDevelopers() {

	fmt.Println("\nRegistered Developers\n")

	if len(developers) == 0 {
		fmt.Println("No developers registered.")
		return
	}

	for _, dev := range developers {

		t, _ := time.Parse(time.RFC3339, dev.CreatedAt)

		fmt.Println("Name:", dev.Name)
		fmt.Println("Email:", dev.Email)
		fmt.Println("Created:", t.Format("2006-01-02 15:04"))
		fmt.Println()
	}
}
