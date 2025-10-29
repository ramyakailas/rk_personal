import requests
import sys
import json
from datetime import datetime

class BookBuddyAPITester:
    def __init__(self, base_url="https://book-buddy-15.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.owner_token = None
        self.friend_token = None
        self.invite_token = None
        self.book_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=data)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f", Expected: {expected_status}"
                if response.text:
                    try:
                        error_data = response.json()
                        details += f", Error: {error_data.get('detail', response.text)}"
                    except:
                        details += f", Response: {response.text[:100]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.text else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_owner_registration(self):
        """Test owner registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        success, response = self.run_test(
            "Owner Registration",
            "POST",
            "auth/register",
            200,
            data={
                "username": f"owner_{timestamp}",
                "email": f"owner_{timestamp}@test.com",
                "password": "TestPass123!"
            }
        )
        if success and 'token' in response:
            self.owner_token = response['token']
            return True
        return False

    def test_owner_login(self):
        """Test owner login with existing credentials"""
        timestamp = datetime.now().strftime('%H%M%S')
        # First register a user
        reg_success, reg_response = self.run_test(
            "Owner Registration for Login Test",
            "POST",
            "auth/register",
            200,
            data={
                "username": f"login_owner_{timestamp}",
                "email": f"login_owner_{timestamp}@test.com",
                "password": "TestPass123!"
            }
        )
        
        if not reg_success:
            return False
            
        # Now test login
        success, response = self.run_test(
            "Owner Login",
            "POST",
            "auth/login",
            200,
            data={
                "username": f"login_owner_{timestamp}",
                "password": "TestPass123!"
            }
        )
        return success and 'token' in response

    def test_create_invite(self):
        """Test creating friend invitation"""
        if not self.owner_token:
            self.log_test("Create Invite", False, "No owner token available")
            return False
            
        timestamp = datetime.now().strftime('%H%M%S')
        success, response = self.run_test(
            "Create Friend Invitation",
            "POST",
            "invites",
            200,
            data={"email": f"friend_{timestamp}@test.com"},
            token=self.owner_token
        )
        if success and 'token' in response:
            self.invite_token = response['token']
            return True
        return False

    def test_validate_invite(self):
        """Test validating invitation token"""
        if not self.invite_token:
            self.log_test("Validate Invite", False, "No invite token available")
            return False
            
        success, response = self.run_test(
            "Validate Invitation Token",
            "GET",
            f"invites/validate/{self.invite_token}",
            200
        )
        return success and response.get('valid') == True

    def test_accept_invite(self):
        """Test friend accepting invitation"""
        if not self.invite_token:
            self.log_test("Accept Invite", False, "No invite token available")
            return False
            
        timestamp = datetime.now().strftime('%H%M%S')
        success, response = self.run_test(
            "Accept Friend Invitation",
            "POST",
            "auth/accept-invite",
            200,
            data={
                "token": self.invite_token,
                "username": f"friend_{timestamp}",
                "password": "FriendPass123!"
            }
        )
        if success and 'token' in response:
            self.friend_token = response['token']
            return True
        return False

    def test_google_books_search(self):
        """Test Google Books API search integration"""
        if not self.owner_token:
            self.log_test("Google Books Search", False, "No owner token available")
            return False
            
        success, response = self.run_test(
            "Google Books Search",
            "GET",
            "books/search",
            200,
            data={"q": "Harry Potter"},
            token=self.owner_token
        )
        return success and isinstance(response, list)

    def test_add_book(self):
        """Test adding book to library"""
        if not self.owner_token:
            self.log_test("Add Book", False, "No owner token available")
            return False
            
        success, response = self.run_test(
            "Add Book to Library",
            "POST",
            "books",
            200,
            data={
                "title": "Test Book",
                "author": "Test Author",
                "description": "A test book for API testing",
                "category": "Fiction",
                "cover_image": "https://example.com/cover.jpg"
            },
            token=self.owner_token
        )
        if success and 'id' in response:
            self.book_id = response['id']
            return True
        return False

    def test_get_books(self):
        """Test getting all books"""
        if not self.owner_token:
            self.log_test("Get Books", False, "No owner token available")
            return False
            
        success, response = self.run_test(
            "Get All Books",
            "GET",
            "books",
            200,
            token=self.owner_token
        )
        return success and isinstance(response, list)

    def test_get_categories(self):
        """Test getting book categories"""
        if not self.owner_token:
            self.log_test("Get Categories", False, "No owner token available")
            return False
            
        success, response = self.run_test(
            "Get Book Categories",
            "GET",
            "books/categories",
            200,
            token=self.owner_token
        )
        return success and isinstance(response, list)

    def test_filter_books_by_category(self):
        """Test filtering books by category"""
        if not self.owner_token:
            self.log_test("Filter Books by Category", False, "No owner token available")
            return False
            
        success, response = self.run_test(
            "Filter Books by Category",
            "GET",
            "books",
            200,
            data={"category": "Fiction"},
            token=self.owner_token
        )
        return success and isinstance(response, list)

    def test_update_read_status(self):
        """Test marking book as read/unread"""
        if not self.owner_token or not self.book_id:
            self.log_test("Update Read Status", False, "No owner token or book ID available")
            return False
            
        success, response = self.run_test(
            "Mark Book as Read",
            "PATCH",
            f"books/{self.book_id}/read-status",
            200,
            data={"is_read": True},
            token=self.owner_token
        )
        return success

    def test_borrow_book(self):
        """Test borrowing a book"""
        if not self.friend_token or not self.book_id:
            self.log_test("Borrow Book", False, "No friend token or book ID available")
            return False
            
        success, response = self.run_test(
            "Borrow Book",
            "POST",
            f"books/{self.book_id}/borrow",
            200,
            token=self.friend_token
        )
        return success

    def test_get_current_borrower(self):
        """Test getting current borrower of a book"""
        if not self.owner_token or not self.book_id:
            self.log_test("Get Current Borrower", False, "No owner token or book ID available")
            return False
            
        success, response = self.run_test(
            "Get Current Borrower",
            "GET",
            f"books/{self.book_id}/current-borrower",
            200,
            token=self.owner_token
        )
        return success

    def test_get_borrow_history(self):
        """Test getting borrow history for a book"""
        if not self.owner_token or not self.book_id:
            self.log_test("Get Borrow History", False, "No owner token or book ID available")
            return False
            
        success, response = self.run_test(
            "Get Borrow History",
            "GET",
            f"books/{self.book_id}/borrow-history",
            200,
            token=self.owner_token
        )
        return success and isinstance(response, list)

    def test_return_book(self):
        """Test returning a borrowed book"""
        if not self.friend_token or not self.book_id:
            self.log_test("Return Book", False, "No friend token or book ID available")
            return False
            
        success, response = self.run_test(
            "Return Book",
            "PATCH",
            f"books/{self.book_id}/return",
            200,
            token=self.friend_token
        )
        return success

    def test_get_users(self):
        """Test getting all users (for friends count)"""
        if not self.owner_token:
            self.log_test("Get Users", False, "No owner token available")
            return False
            
        success, response = self.run_test(
            "Get All Users",
            "GET",
            "users",
            200,
            token=self.owner_token
        )
        return success and isinstance(response, list)

    def test_get_current_user(self):
        """Test getting current user info"""
        if not self.owner_token:
            self.log_test("Get Current User", False, "No owner token available")
            return False
            
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "users/me",
            200,
            token=self.owner_token
        )
        return success

def main():
    print("🚀 Starting BookShelf Buddy API Tests...")
    print("=" * 50)
    
    tester = BookBuddyAPITester()
    
    # Test sequence following user journey
    print("\n📝 Testing Owner Registration & Login...")
    tester.test_owner_registration()
    tester.test_owner_login()
    
    print("\n👥 Testing Friend Invitation Flow...")
    tester.test_create_invite()
    tester.test_validate_invite()
    tester.test_accept_invite()
    
    print("\n📚 Testing Book Management...")
    tester.test_google_books_search()
    tester.test_add_book()
    tester.test_get_books()
    tester.test_get_categories()
    tester.test_filter_books_by_category()
    tester.test_update_read_status()
    
    print("\n📖 Testing Borrow/Return Flow...")
    tester.test_borrow_book()
    tester.test_get_current_borrower()
    tester.test_get_borrow_history()
    tester.test_return_book()
    
    print("\n👤 Testing User Management...")
    tester.test_get_users()
    tester.test_get_current_user()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed. Check details above.")
        print("\nFailed tests:")
        for result in tester.test_results:
            if not result['success']:
                print(f"  - {result['test']}: {result['details']}")
        return 1

if __name__ == "__main__":
    sys.exit(main())