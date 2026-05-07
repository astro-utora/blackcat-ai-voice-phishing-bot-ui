"""
Quick start script for the Mock WebSocket Server
"""

import subprocess
import sys
import os

def install_requirements():
    """Install required packages"""
    print("Installing required packages...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("Packages installed successfully!")
        return True
    except subprocess.CalledProcessError as e:
        print(f"Failed to install packages: {e}")
        return False

def start_server():
    """Start the mock server"""
    print("Starting Mock WebSocket Server...")
    try:
        # Run the mock server
        subprocess.run([sys.executable, "main.py"])
    except KeyboardInterrupt:
        print("\nServer stopped by user")
    except Exception as e:
        print(f"Error starting server: {e}")

def main():
    print("Mock Avatar WebSocket Server Setup")
    print("=" * 40)
    
    # Check if requirements file exists
    if not os.path.exists("requirements.txt"):
        print("requirements.txt not found!")
        return
    
    # Check if mock server file exists
    if not os.path.exists("main.py"):
        print("main.py not found!")
        return
    
    # Install requirements
    if not install_requirements():
        return
    
    print("\nMock server provides:")
    print("   • Realistic conversation simulations")
    print("   • Multiple test call scenarios")
    print("   • Proper WebSocket message formats")
    
    start_server()

if __name__ == "__main__":
    main()