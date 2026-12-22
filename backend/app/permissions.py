"""Admin permissions. A staff user's AdminRole holds a list of these keys; "*" grants everything."""

PERMISSIONS: dict[str, str] = {
    "dashboard": "View the dashboard and analytics",
    "products": "Create and edit products and categories",
    "inventory": "Adjust stock and view the inventory ledger",
    "orders": "View and update orders and shipping",
    "payments": "View payments and issue refunds",
    "returns": "Handle return requests",
    "customers": "View and manage customers",
    "marketing": "Manage coupons and offers",
    "content": "Manage banners, pages and reviews",
    "messages": "Read contact messages and subscribers",
    "settings": "Edit store, shipping and email settings",
    "staff": "Manage staff accounts and roles",
}

DEFAULT_ROLES: list[dict] = [
    {"name": "Super Admin", "description": "Full access to everything", "permissions": ["*"], "is_system": True},
    {
        "name": "Store Manager",
        "description": "Runs the store day to day; no staff or settings access",
        "permissions": ["dashboard", "products", "inventory", "orders", "payments", "returns", "customers",
                        "marketing", "content", "messages"],
        "is_system": False,
    },
    {
        "name": "Fulfilment",
        "description": "Packs and ships orders, keeps stock up to date",
        "permissions": ["dashboard", "orders", "inventory", "returns"],
        "is_system": False,
    },
    {
        "name": "Customer Support",
        "description": "Helps customers with orders, returns and messages",
        "permissions": ["orders", "returns", "customers", "messages", "content"],
        "is_system": False,
    },
]


def has(perms: list[str], needed: str) -> bool:
    return "*" in perms or needed in perms
