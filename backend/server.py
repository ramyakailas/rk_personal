from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: EmailStr
    role: str  # 'owner' or 'friend'
    created_by: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class PasswordResetRequest(BaseModel):
    email: EmailStr

class PasswordReset(BaseModel):
    token: str
    new_password: str

class PasswordResetToken(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    token: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    expires_at: str
    used: bool = False

class InviteAccept(BaseModel):
    token: str
    username: str
    password: str

class Book(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    google_book_id: Optional[str] = None
    title: str
    author: str
    description: Optional[str] = None
    cover_image: Optional[str] = None
    category: str
    reading_status: str = "unread"  # "unread", "reading", "read"
    is_read: bool = False  # Keep for backward compatibility
    owned: bool = True  # New field: whether you physically own the book
    added_by: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class BookCreate(BaseModel):
    google_book_id: Optional[str] = None
    title: str
    author: str
    description: Optional[str] = None
    cover_image: Optional[str] = None
    category: str
    owned: bool = True  # Default to owned when adding a book

class BookReadStatus(BaseModel):
    reading_status: str  # "unread", "reading", "read"

class BorrowRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    book_id: str
    borrowed_by_user_id: str
    borrowed_by_username: str
    borrowed_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    returned_at: Optional[str] = None
    status: str  # 'borrowed' or 'returned'

class BorrowCreate(BaseModel):
    book_id: str

class BorrowManual(BaseModel):
    book_id: str
    borrower_name: str

class Invitation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    invited_by: str
    token: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "pending"  # 'pending' or 'accepted'
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class InviteCreate(BaseModel):
    email: EmailStr

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=30)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Auth endpoints
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"username": user_data.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    existing_email = await db.users.find_one({"email": user_data.email})
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    user = User(
        username=user_data.username,
        email=user_data.email,
        role="owner"
    )
    
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_access_token({"sub": user.id})
    return {"user": user, "token": token}

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    user = await db.users.find_one({"username": login_data.username}, {"_id": 0})
    if not user or not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_obj = User(**user)
    token = create_access_token({"sub": user_obj.id})
    return {"user": user_obj, "token": token}

@api_router.post("/auth/accept-invite")
async def accept_invite(invite_data: InviteAccept):
    # Find invitation
    invite = await db.invitations.find_one({"token": invite_data.token, "status": "pending"}, {"_id": 0})
    if not invite:
        raise HTTPException(status_code=404, detail="Invalid or expired invitation")
    
    # Check if username exists
    existing = await db.users.find_one({"username": invite_data.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user = User(
        username=invite_data.username,
        email=invite["email"],
        role="friend",
        created_by=invite["invited_by"]
    )
    
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(invite_data.password)
    
    await db.users.insert_one(user_dict)
    await db.invitations.update_one({"token": invite_data.token}, {"$set": {"status": "accepted"}})
    
    token = create_access_token({"sub": user.id})
    return {"user": user, "token": token}

@api_router.post("/auth/forgot-password")
async def forgot_password(reset_request: PasswordResetRequest):
    # Check if user exists
    user = await db.users.find_one({"email": reset_request.email})
    if not user:
        # Don't reveal if email exists or not for security
        return {"message": "If the email exists, a reset link has been generated"}
    
    # Create password reset token (expires in 1 hour)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    reset_token = PasswordResetToken(
        email=reset_request.email,
        expires_at=expires_at.isoformat()
    )
    
    await db.password_reset_tokens.insert_one(reset_token.model_dump())
    
    return {
        "message": "Password reset link generated",
        "token": reset_token.token,
        "expires_at": reset_token.expires_at
    }

@api_router.get("/auth/validate-reset-token/{token}")
async def validate_reset_token(token: str):
    reset_token = await db.password_reset_tokens.find_one({
        "token": token,
        "used": False
    }, {"_id": 0})
    
    if not reset_token:
        raise HTTPException(status_code=404, detail="Invalid or expired reset token")
    
    # Check if expired
    expires_at = datetime.fromisoformat(reset_token["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Reset token has expired")
    
    return {"email": reset_token["email"], "valid": True}

@api_router.post("/auth/reset-password")
async def reset_password(reset_data: PasswordReset):
    # Find and validate token
    reset_token = await db.password_reset_tokens.find_one({
        "token": reset_data.token,
        "used": False
    }, {"_id": 0})
    
    if not reset_token:
        raise HTTPException(status_code=404, detail="Invalid or expired reset token")
    
    # Check if expired
    expires_at = datetime.fromisoformat(reset_token["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Reset token has expired")
    
    # Update user password
    result = await db.users.update_one(
        {"email": reset_token["email"]},
        {"$set": {"password_hash": hash_password(reset_data.new_password)}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Mark token as used
    await db.password_reset_tokens.update_one(
        {"token": reset_data.token},
        {"$set": {"used": True}}
    )
    
    return {"message": "Password reset successful"}

# Invitation endpoints
@api_router.post("/invites", response_model=Invitation)
async def create_invite(invite_data: InviteCreate, current_user: User = Depends(get_current_user)):
    # Check if already invited or user exists
    existing = await db.invitations.find_one({"email": invite_data.email, "status": "pending"})
    if existing:
        raise HTTPException(status_code=400, detail="Invitation already sent to this email")
    
    existing_user = await db.users.find_one({"email": invite_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    invitation = Invitation(
        email=invite_data.email,
        invited_by=current_user.id
    )
    
    await db.invitations.insert_one(invitation.model_dump())
    return invitation

@api_router.get("/invites", response_model=List[Invitation])
async def get_invites(current_user: User = Depends(get_current_user)):
    invites = await db.invitations.find({"invited_by": current_user.id}, {"_id": 0}).to_list(1000)
    return invites

@api_router.get("/invites/validate/{token}")
async def validate_invite(token: str):
    invite = await db.invitations.find_one({"token": token, "status": "pending"}, {"_id": 0})
    if not invite:
        raise HTTPException(status_code=404, detail="Invalid or expired invitation")
    return {"email": invite["email"], "valid": True}

# Book endpoints
@api_router.get("/books/search")
async def search_books(q: str, current_user: User = Depends(get_current_user)):
    async with httpx.AsyncClient() as client:
        try:
            # Use Open Library API (no geographical restrictions)
            response = await client.get(
                "https://openlibrary.org/search.json",
                params={"q": q, "limit": 10},
                timeout=10.0
            )
            
            if response.status_code != 200:
                logger.warning(f"Open Library API returned status {response.status_code}")
                return []
            
            data = response.json()
            
            books = []
            for doc in data.get("docs", []):
                # Get cover image URL - try multiple approaches
                thumbnail = ""
                cover_id = doc.get("cover_i")
                if cover_id:
                    thumbnail = f"https://covers.openlibrary.org/b/id/{cover_id}-L.jpg"
                else:
                    # Try using ISBN if available
                    isbn = doc.get("isbn", [])
                    if isbn and len(isbn) > 0:
                        thumbnail = f"https://covers.openlibrary.org/b/isbn/{isbn[0]}-L.jpg"
                
                books.append({
                    "id": doc.get("key", "").replace("/works/", ""),
                    "title": doc.get("title", "Unknown"),
                    "authors": doc.get("author_name", []),
                    "description": doc.get("first_sentence", [""])[0] if doc.get("first_sentence") else "",
                    "thumbnail": thumbnail,
                    "categories": doc.get("subject", [])[:3] if doc.get("subject") else []
                })
            
            return books
        except httpx.TimeoutException:
            logger.error("Open Library API timeout")
            return []
        except Exception as e:
            logger.error(f"Error searching books: {str(e)}")
            return []

@api_router.post("/books", response_model=Book)
async def create_book(book_data: BookCreate, current_user: User = Depends(get_current_user)):
    book = Book(
        google_book_id=book_data.google_book_id,
        title=book_data.title,
        author=book_data.author,
        description=book_data.description,
        cover_image=book_data.cover_image,
        category=book_data.category,
        added_by=current_user.id
    )
    
    await db.books.insert_one(book.model_dump())
    return book

@api_router.get("/books", response_model=List[Book])
async def get_books(category: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {}
    if category:
        query["category"] = category
    
    books = await db.books.find(query, {"_id": 0}).to_list(1000)
    return books

@api_router.get("/books/categories")
async def get_categories(current_user: User = Depends(get_current_user)):
    categories = await db.books.distinct("category")
    return categories

@api_router.patch("/books/{book_id}/read-status")
async def update_read_status(book_id: str, status_data: BookReadStatus, current_user: User = Depends(get_current_user)):
    # Validate status
    valid_statuses = ["unread", "reading", "read"]
    if status_data.reading_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    # Update both reading_status and is_read for backward compatibility
    result = await db.books.update_one(
        {"id": book_id},
        {"$set": {
            "reading_status": status_data.reading_status,
            "is_read": status_data.reading_status == "read"
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Book not found")
    
    book = await db.books.find_one({"id": book_id}, {"_id": 0})
    return Book(**book)

@api_router.post("/books/borrow-manual", response_model=BorrowRecord)
async def borrow_book_manual(borrow_data: BorrowManual, current_user: User = Depends(get_current_user)):
    # Check if book exists
    book = await db.books.find_one({"id": borrow_data.book_id})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Check if already borrowed and not returned
    existing = await db.borrow_records.find_one({
        "book_id": borrow_data.book_id,
        "status": "borrowed"
    })
    if existing:
        raise HTTPException(status_code=400, detail="Book is already borrowed")
    
    record = BorrowRecord(
        book_id=borrow_data.book_id,
        borrowed_by_user_id="manual",
        borrowed_by_username=borrow_data.borrower_name,
        status="borrowed"
    )
    
    await db.borrow_records.insert_one(record.model_dump())
    return record

@api_router.post("/books/{book_id}/borrow", response_model=BorrowRecord)
async def borrow_book(book_id: str, current_user: User = Depends(get_current_user)):
    # Check if book exists
    book = await db.books.find_one({"id": book_id})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Check if already borrowed and not returned
    existing = await db.borrow_records.find_one({
        "book_id": book_id,
        "status": "borrowed"
    })
    if existing:
        raise HTTPException(status_code=400, detail="Book is already borrowed")
    
    record = BorrowRecord(
        book_id=book_id,
        borrowed_by_user_id=current_user.id,
        borrowed_by_username=current_user.username,
        status="borrowed"
    )
    
    await db.borrow_records.insert_one(record.model_dump())
    return record

@api_router.patch("/books/{book_id}/return")
async def return_book(book_id: str, current_user: User = Depends(get_current_user)):
    record = await db.borrow_records.find_one({
        "book_id": book_id,
        "status": "borrowed"
    })
    
    if not record:
        raise HTTPException(status_code=404, detail="No active borrow record found")
    
    await db.borrow_records.update_one(
        {"id": record["id"]},
        {"$set": {
            "status": "returned",
            "returned_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    updated_record = await db.borrow_records.find_one({"id": record["id"]}, {"_id": 0})
    return BorrowRecord(**updated_record)

@api_router.get("/books/{book_id}/borrow-history", response_model=List[BorrowRecord])
async def get_borrow_history(book_id: str, current_user: User = Depends(get_current_user)):
    records = await db.borrow_records.find({"book_id": book_id}, {"_id": 0}).to_list(1000)
    return records

@api_router.get("/books/{book_id}/current-borrower")
async def get_current_borrower(book_id: str, current_user: User = Depends(get_current_user)):
    record = await db.borrow_records.find_one({
        "book_id": book_id,
        "status": "borrowed"
    }, {"_id": 0})
    
    if not record:
        return None
    
    return BorrowRecord(**record)

@api_router.delete("/books/{book_id}")
async def delete_book(book_id: str, current_user: User = Depends(get_current_user)):
    # Check if book exists
    book = await db.books.find_one({"id": book_id})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Delete the book
    result = await db.books.delete_one({"id": book_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Also delete all borrow records for this book
    await db.borrow_records.delete_many({"book_id": book_id})
    
    return {"message": "Book deleted successfully"}

@api_router.patch("/books/{book_id}")
async def update_book(book_id: str, book_data: dict, current_user: User = Depends(get_current_user)):
    # Check if book exists
    book = await db.books.find_one({"id": book_id})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    # Update allowed fields
    update_data = {}
    if "category" in book_data and book_data["category"]:
        update_data["category"] = book_data["category"]
    if "title" in book_data and book_data["title"]:
        update_data["title"] = book_data["title"]
    if "author" in book_data and book_data["author"]:
        update_data["author"] = book_data["author"]
    if "cover_image" in book_data:
        update_data["cover_image"] = book_data["cover_image"]  # Allow empty string to remove cover
    if "owned" in book_data:
        update_data["owned"] = book_data["owned"]
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No valid fields to update")
    
    result = await db.books.update_one(
        {"id": book_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Book not found")
    
    updated_book = await db.books.find_one({"id": book_id}, {"_id": 0})
    return Book(**updated_book)

# User endpoints
@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_user)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.get("/users/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()