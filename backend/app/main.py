from fastapi import FastAPI
from backend.app.api.restaurant import router as restaurant_router
from backend.app.api.menu import router as menu_router
from backend.app.api.cart import router as cart_router
from backend.app.api.auth import router as auth_router
from backend.app.api.order import router as order_router
app = FastAPI(
    title="Twiggy Genie API",
    description="Your Wish. Our Genie. Deliciously Delivered!",
    version="1.0.0"
)

app.include_router(restaurant_router)
app.include_router(menu_router)
app.include_router(cart_router)
app.include_router(auth_router)
app.include_router(order_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to Twiggy Genie!",
        "status": "API is running successfully"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}