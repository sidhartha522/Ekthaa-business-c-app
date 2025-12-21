"""
Delete business_details collection (not needed anymore)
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
    print("Cleaning up business_details collection")
    print("="*50 + "\n")
    
    try:
        # Delete business_details collection
        print("Deleting 'business_details' collection...")
        try:
            databases.delete_collection(
                database_id=database_id,
                collection_id='business_details'
            )
            print("✓ Deleted 'business_details' collection")
        except AppwriteException as e:
            if 'not found' in str(e).lower():
                print("⚠ 'business_details' collection doesn't exist")
            else:
                raise
        
        print("\n" + "="*50)
        print("✓ Cleanup Complete!")
        print("="*50 + "\n")
        
    except AppwriteException as e:
        print(f"\n✗ Error: {str(e)}\n")
        return False
    
    return True

if __name__ == '__main__':
    main()
