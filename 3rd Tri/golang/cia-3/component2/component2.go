package main

import (
	"bufio"
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const (
	accountsFile = "accounts.json"
)

var validRoles = map[string]struct{}{
	"admin":   {},
	"auditor": {},
	"analyst": {},
}

// Demo key for this internal CLI assignment. For production, use environment-based key management.
var encryptionKey = [32]byte{
	0x13, 0x77, 0x9A, 0x2C, 0x5E, 0xA1, 0xB3, 0x44,
	0x8F, 0x10, 0xDE, 0x7B, 0x91, 0x22, 0xC7, 0xF1,
	0x4D, 0xE5, 0x60, 0xAB, 0xC2, 0x33, 0x78, 0x99,
	0x0F, 0xAD, 0x6B, 0x1C, 0xD8, 0x52, 0xE0, 0x3A,
}

type Account struct {
	Username          string `json:"username"`
	EncryptedPassword string `json:"encrypted_password"`
	Role              string `json:"role"`
	CreatedAt         string `json:"created_at"`
}

type AccountStore struct {
	Users []Account `json:"users"`
}

func main() {
	store, err := loadOrInitStore(accountsFile)
	if err != nil {
		fmt.Printf("Failed to initialize account store: %v\n", err)
		return
	}

	reader := bufio.NewReader(os.Stdin)

	for {
		fmt.Println("\n==== Account Registry CLI ====")
		fmt.Println("1. Signup")
		fmt.Println("2. Login")
		fmt.Println("3. Exit")

		choice, err := prompt(reader, "Choose an option: ")
		if err != nil {
			fmt.Printf("Input error: %v\n", err)
			continue
		}

		switch choice {
		case "1":
			if err := signup(reader, &store); err != nil {
				fmt.Printf("Signup failed: %v\n", err)
				continue
			}
			if err := saveStore(accountsFile, store); err != nil {
				fmt.Printf("Failed to persist account: %v\n", err)
				continue
			}
			fmt.Println("Signup successful.")
		case "2":
			ok, err := login(reader, store)
			if err != nil {
				fmt.Printf("Login failed: %v\n", err)
				continue
			}
			if ok {
				fmt.Println("Login successful.")
			} else {
				fmt.Println("Authentication failed.")
			}
		case "3":
			fmt.Println("Exiting.")
			return
		default:
			fmt.Println("Invalid choice. Please select 1, 2, or 3.")
		}
	}
}

func signup(reader *bufio.Reader, store *AccountStore) error {
	username, err := prompt(reader, "Enter username: ")
	if err != nil {
		return err
	}
	if username == "" {
		return errors.New("username cannot be empty")
	}

	if userExists(store.Users, username) {
		return fmt.Errorf("duplicate username '%s' is not allowed", username)
	}

	passwordInput, err := prompt(reader, "Enter password: ")
	if err != nil {
		return err
	}
	if passwordInput == "" {
		return errors.New("password cannot be empty")
	}
	password := []byte(passwordInput)
	passwordInput = ""

	encryptedPassword, err := encryptPassword(password)
	zeroBytes(password)
	if err != nil {
		return fmt.Errorf("could not secure password: %w", err)
	}

	role, err := prompt(reader, "Enter role (admin/auditor/analyst): ")
	if err != nil {
		return err
	}
	role = strings.ToLower(role)
	if _, ok := validRoles[role]; !ok {
		return errors.New("role must be one of: admin, auditor, analyst")
	}

	store.Users = append(store.Users, Account{
		Username:          username,
		EncryptedPassword: encryptedPassword,
		Role:              role,
		CreatedAt:         time.Now().UTC().Format(time.RFC3339),
	})

	return nil
}

func login(reader *bufio.Reader, store AccountStore) (bool, error) {
	username, err := prompt(reader, "Enter username: ")
	if err != nil {
		return false, err
	}

	passwordInput, err := prompt(reader, "Enter password: ")
	if err != nil {
		return false, err
	}
	inputPwd := []byte(passwordInput)
	passwordInput = ""
	defer zeroBytes(inputPwd)

	for _, acc := range store.Users {
		if acc.Username != username {
			continue
		}

		storedPwd, decErr := decryptPassword(acc.EncryptedPassword)
		if decErr != nil {
			// Tampering or corruption in stored encrypted password should fail authentication.
			return false, nil
		}
		// fmt.Println(">>>>>>>>>>>>>>>>>>>>>>>>>>", storedPwd)
		matched := subtle.ConstantTimeCompare(storedPwd, inputPwd) == 1
		zeroBytes(storedPwd)
		return matched, nil
	}

	return false, nil
}

func userExists(users []Account, username string) bool {
	for _, u := range users {
		if u.Username == username {
			return true
		}
	}
	return false
}

func prompt(reader *bufio.Reader, label string) (string, error) {
	fmt.Print(label)
	text, err := reader.ReadString('\n')
	if err != nil {
		if errors.Is(err, io.EOF) {
			return strings.TrimSpace(text), nil
		}
		return "", err
	}
	return strings.TrimSpace(text), nil
}

func encryptPassword(plain []byte) (string, error) {
	block, err := aes.NewCipher(encryptionKey[:])
	if err != nil {
		return "", err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}

	nonce := make([]byte, gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return "", err
	}

	cipherText := gcm.Seal(nil, nonce, plain, nil)
	combined := append(nonce, cipherText...)
	return base64.StdEncoding.EncodeToString(combined), nil
}

func decryptPassword(encoded string) ([]byte, error) {
	combined, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil {
		return nil, err
	}

	block, err := aes.NewCipher(encryptionKey[:])
	if err != nil {
		return nil, err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}

	nonceSize := gcm.NonceSize()
	if len(combined) < nonceSize {
		return nil, errors.New("invalid encrypted payload")
	}

	nonce, cipherText := combined[:nonceSize], combined[nonceSize:]
	plain, err := gcm.Open(nil, nonce, cipherText, nil)
	if err != nil {
		return nil, err
	}

	return plain, nil
}

func loadOrInitStore(path string) (AccountStore, error) {
	if _, err := os.Stat(path); errors.Is(err, os.ErrNotExist) {
		empty := AccountStore{Users: []Account{}}
		if err := saveStore(path, empty); err != nil {
			return AccountStore{}, err
		}
		return empty, nil
	}

	content, err := os.ReadFile(path)
	if err != nil {
		return AccountStore{}, err
	}

	if len(bytes.TrimSpace(content)) == 0 {
		empty := AccountStore{Users: []Account{}}
		if err := saveStore(path, empty); err != nil {
			return AccountStore{}, err
		}
		return empty, nil
	}

	var store AccountStore
	if err := json.Unmarshal(content, &store); err != nil {
		backupPath, backupErr := backupCorruptFile(path)
		if backupErr != nil {
			return AccountStore{}, fmt.Errorf("invalid JSON and backup failed: %v (unmarshal error: %w)", backupErr, err)
		}
		fmt.Printf("Warning: '%s' is corrupted. Backed up to '%s' and created a fresh file.\n", path, backupPath)

		empty := AccountStore{Users: []Account{}}
		if saveErr := saveStore(path, empty); saveErr != nil {
			return AccountStore{}, saveErr
		}
		return empty, nil
	}

	if store.Users == nil {
		store.Users = []Account{}
	}

	return store, nil
}

func saveStore(path string, store AccountStore) error {
	if store.Users == nil {
		store.Users = []Account{}
	}

	data, err := json.MarshalIndent(store, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(path, data, 0o600)
}

func backupCorruptFile(path string) (string, error) {
	timestamp := time.Now().UTC().Format("20060102T150405")
	ext := filepath.Ext(path)
	base := strings.TrimSuffix(path, ext)
	backup := fmt.Sprintf("%s.corrupt.%s%s", base, timestamp, ext)

	if err := os.Rename(path, backup); err != nil {
		return "", err
	}
	return backup, nil
}

func zeroBytes(b []byte) {
	for i := range b {
		b[i] = 0
	}
}
