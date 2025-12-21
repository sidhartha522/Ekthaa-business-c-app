"""
Update existing businesses collection with tagline attribute
"""
import os
from dotenv import load_dotenv
from appwrite.client import Client
from appwrite.services.databases import Databases
from appwrite.exception import AppwriteException

load_dotenv()

def main():
    # Initialize Appwrite
    client = Client()
    client.set_endpoint(os.environ.get('APPWRITE_ENDPOINT', 'https://cloud.appwrite.io/v1'))
    client.set_project(os.environ.get('APPWRITE_PROJECT_ID'))
    client.set_key(os.environ.get('APPWRITE_API_KEY'))
    
    databases = Databases(client)
    database_id = os.environ.get('APPWRITE_DATABASE_ID', 'kathape_business')
    
    print("\n" + "="*50)
    print("Updating Businesses Collection")
    print("="*50 + "\n")
    
    try:
        # Add tagline attribute to businesses collection
        print("Adding 'tagline' attribute to businesses collection...")
        try:
            databases.create_string_attribute(
                database_id=database_id,
                collection_id='businesses',
                key='tagline',
                size=500,
                required=False
            )
            print("✓ Added 'tagline' attribute")
        except AppwriteException as e:
            if 'Attribute already exists' in str(e):
                print("⚠ 'tagline' attribute already exists")
            else:
                raise
        
        print("\n" + "="*50)
        print("✓ Update Complete!")
        print("="*50 + "\n")
        
    except AppwriteException as e:
        print(f"\n✗ Error: {str(e)}\n")
        return False
    
    return True

if __name__ == '__main__':
    main()
