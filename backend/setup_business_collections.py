"""
Setup script to create Business Management collections in Appwrite
Creates: vouchers, offers, and business_details collections
"""
import os
from dotenv import load_dotenv
from appwrite.client import Client
from appwrite.services.databases import Databases
from appwrite.id import ID
from appwrite.exception import AppwriteException

load_dotenv()

# Initialize Appwrite client
client = Client()
client.set_endpoint(os.getenv('APPWRITE_ENDPOINT', 'https://cloud.appwrite.io/v1'))
client.set_project(os.getenv('APPWRITE_PROJECT_ID'))
client.set_key(os.getenv('APPWRITE_API_KEY'))

databases = Databases(client)
database_id = os.getenv('APPWRITE_DATABASE_ID', 'kathape_business')

def create_collection(collection_id, collection_name):
    """Create a collection if it doesn't exist"""
    try:
        # Try to get the collection
        databases.get_collection(database_id, collection_id)
        print(f"✓ Collection '{collection_name}' already exists")
        return True
    except AppwriteException as e:
        if e.code == 404:
            # Collection doesn't exist, create it
            try:
                databases.create_collection(
                    database_id=database_id,
                    collection_id=collection_id,
                    name=collection_name,
                    permissions=[
                        'read("any")',
                        'create("users")',
                        'update("users")',
                        'delete("users")'
                    ],
                    document_security=True
                )
                print(f"✓ Created collection '{collection_name}'")
                return True
            except AppwriteException as create_error:
                print(f"✗ Error creating collection '{collection_name}': {create_error.message}")
                return False
        else:
            print(f"✗ Error checking collection '{collection_name}': {e.message}")
            return False

def create_attribute(collection_id, attr_type, key, **kwargs):
    """Create an attribute in a collection"""
    try:
        if attr_type == 'string':
            databases.create_string_attribute(
                database_id=database_id,
                collection_id=collection_id,
                key=key,
                size=kwargs.get('size', 255),
                required=kwargs.get('required', False),
                default=kwargs.get('default', None)
            )
        elif attr_type == 'integer':
            databases.create_integer_attribute(
                database_id=database_id,
                collection_id=collection_id,
                key=key,
                required=kwargs.get('required', False),
                default=kwargs.get('default', None)
            )
        elif attr_type == 'float':
            databases.create_float_attribute(
                database_id=database_id,
                collection_id=collection_id,
                key=key,
                required=kwargs.get('required', False),
                default=kwargs.get('default', None)
            )
        elif attr_type == 'datetime':
            databases.create_datetime_attribute(
                database_id=database_id,
                collection_id=collection_id,
                key=key,
                required=kwargs.get('required', False),
                default=kwargs.get('default', None)
            )
        print(f"  ✓ Created attribute '{key}' ({attr_type})")
        return True
    except AppwriteException as e:
        if 'already exists' in e.message.lower():
            print(f"  - Attribute '{key}' already exists")
            return True
        else:
            print(f"  ✗ Error creating attribute '{key}': {e.message}")
            return False

def setup_vouchers_collection():
    """Setup vouchers collection"""
    print("\n=== Setting up Vouchers Collection ===")
    collection_id = 'vouchers'
    
    if not create_collection(collection_id, 'Vouchers'):
        return False
    
    # Wait a bit for collection to be ready
    import time
    time.sleep(2)
    
    # Create attributes
    attributes = [
        ('string', 'business_id', {'required': True, 'size': 255}),
        ('string', 'title', {'required': False, 'size': 255}),
        ('string', 'description', {'required': False, 'size': 1000}),
        ('float', 'amount', {'required': True}),
        ('float', 'minPurchase', {'required': False, 'default': 0}),
        ('datetime', 'validFrom', {'required': True}),
        ('datetime', 'validUntil', {'required': True}),
        ('integer', 'quantity', {'required': True}),
        ('string', 'status', {'required': False, 'size': 50, 'default': 'draft'}),
    ]
    
    for attr in attributes:
        create_attribute(collection_id, attr[0], attr[1], **attr[2] if len(attr) > 2 else {})
        time.sleep(1)  # Wait between attribute creations
    
    print("✓ Vouchers collection setup complete")
    return True

def setup_offers_collection():
    """Setup offers collection"""
    print("\n=== Setting up Offers Collection ===")
    collection_id = 'offers'
    
    if not create_collection(collection_id, 'Offers'):
        return False
    
    import time
    time.sleep(2)
    
    # Create attributes
    attributes = [
        ('string', 'business_id', {'required': True, 'size': 255}),
        ('string', 'name', {'required': True, 'size': 255}),
        ('string', 'description', {'required': False, 'size': 1000}),
        ('string', 'offerType', {'required': True, 'size': 50}),
        ('float', 'discountValue', {'required': False}),
        ('integer', 'buyQuantity', {'required': False}),
        ('integer', 'getQuantity', {'required': False}),
        ('float', 'specialPrice', {'required': False}),
        ('float', 'originalPrice', {'required': False}),
        ('string', 'applicableOn', {'required': False, 'size': 100, 'default': 'entire_store'}),
        ('float', 'minPurchase', {'required': False, 'default': 0}),
        ('float', 'maxDiscount', {'required': False, 'default': 0}),
        ('datetime', 'startDate', {'required': True}),
        ('datetime', 'endDate', {'required': True}),
        ('string', 'status', {'required': False, 'size': 50, 'default': 'active'}),
    ]
    
    for attr in attributes:
        create_attribute(collection_id, attr[0], attr[1], **attr[2] if len(attr) > 2 else {})
        time.sleep(1)
    
    print("✓ Offers collection setup complete")
    return True

def setup_business_details_collection():
    """Setup business_details collection"""
    print("\n=== Setting up Business Details Collection ===")
    collection_id = 'business_details'
    
    if not create_collection(collection_id, 'Business Details'):
        return False
    
    import time
    time.sleep(2)
    
    # Create attributes
    attributes = [
        ('string', 'business_id', {'required': True, 'size': 255}),
        ('string', 'businessName', {'required': False, 'size': 255}),
        ('string', 'tagline', {'required': False, 'size': 500}),
        ('string', 'category', {'required': False, 'size': 100}),
        ('string', 'address', {'required': False, 'size': 1000}),
        ('string', 'latitude', {'required': False, 'size': 50}),
        ('string', 'longitude', {'required': False, 'size': 50}),
        ('string', 'phone', {'required': False, 'size': 50}),
        ('string', 'email', {'required': False, 'size': 255}),
    ]
    
    for attr in attributes:
        create_attribute(collection_id, attr[0], attr[1], **attr[2] if len(attr) > 2 else {})
        time.sleep(1)
    
    print("✓ Business Details collection setup complete")
    return True

def create_indexes():
    """Create indexes for better query performance"""
    print("\n=== Creating Indexes ===")
    
    import time
    
    collections = [
        ('vouchers', 'business_id_idx', 'business_id'),
        ('offers', 'business_id_idx', 'business_id'),
        ('business_details', 'business_id_idx', 'business_id'),
    ]
    
    for collection_id, index_key, attribute in collections:
        try:
            databases.create_index(
                database_id=database_id,
                collection_id=collection_id,
                key=index_key,
                type='key',
                attributes=[attribute]
            )
            print(f"✓ Created index '{index_key}' on {collection_id}")
            time.sleep(1)
        except AppwriteException as e:
            if 'already exists' in e.message.lower() or 'index with the requested' in e.message.lower():
                print(f"  - Index '{index_key}' on {collection_id} already exists")
            else:
                print(f"✗ Error creating index on {collection_id}: {e.message}")

if __name__ == '__main__':
    print("================================================")
    print("Appwrite Business Management Collections Setup")
    print("================================================")
    
    try:
        # Setup collections
        vouchers_success = setup_vouchers_collection()
        offers_success = setup_offers_collection()
        business_details_success = setup_business_details_collection()
        
        # Create indexes
        if vouchers_success and offers_success and business_details_success:
            import time
            time.sleep(3)  # Wait for all attributes to be ready
            create_indexes()
        
        print("\n================================================")
        print("✓ Setup Complete!")
        print("================================================")
        print("\nYou can now use the Business Management features:")
        print("  - Create and manage vouchers")
        print("  - Create and manage offers")
        print("  - Update business details")
        print("\nRestart your Android app to see the changes.")
        
    except Exception as e:
        print(f"\n✗ Setup failed: {str(e)}")
        print("\nPlease check your Appwrite credentials in .env file:")
        print("  - APPWRITE_ENDPOINT")
        print("  - APPWRITE_PROJECT_ID")
        print("  - APPWRITE_API_KEY")
        print("  - APPWRITE_DATABASE_ID")
