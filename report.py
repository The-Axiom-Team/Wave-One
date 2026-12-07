import os
import sys
from datetime import datetime
from pathlib import Path

# ==================== CONFIGURATION ====================
# اطلاعات برنامه
APP_NAME = "Wave"
APP_DESCRIPTION = "a music player"
APP_TYPE = "Modular"

# پوشه‌هایی که باید اسکن شوند
# کاربر می‌تواند پوشه‌های جدید به این لیست اضافه کند
FOLDERS_TO_SCAN = [
    "static",      # فایل‌های استاتیک (CSS, JS, images)
    "templates",   # فایل‌های HTML
    # "new_folder",  # مثال: پوشه جدید
    # "another_folder",  # مثال: پوشه دیگر
]

# پوشه‌هایی که نباید اسکن شوند (ignore folders)
IGNORE_FOLDERS = [
    "fonts",
    "enix",
    # "node_modules",  # مثال: پوشه node_modules
    # "vendor",  # مثال: پوشه vendor
    # ".git",  # مثال: پوشه git
]

# فایل‌های ریشه که باید اسکن شوند
ROOT_FILES_TO_SCAN = [
    "app.py",
    #"report.py",
    # "config.py",  # مثال: فایل کانفیگ
    # "database.py",  # مثال: فایل دیتابیس
]

# پوشه خروجی
REPORT_FOLDER = "report"
OUTPUT_FILE = "update.txt"

# ==================== FUNCTIONS ====================

def get_header_comment():
    """ساخت کامنت header برای شروع فایل"""
    header = f"""This Code Belongs To {APP_NAME}
This Program Is For {APP_DESCRIPTION}

STRICT CODE MODIFICATION RULES:

0. If You Think It is needed send all of the parts of the code

1. ONLY MODIFY CODE THAT THE USER HAS EXPLICITLY REQUESTED TO BE MODIFIED.

2. DO NOT MODIFY ANY OTHER PART OF THE CODE FOR ANY REASON.

3. DO NOT ADD, REMOVE, REFACTOR, REWRITE, OPTIMIZE, IMPROVE, CLEAN UP,
   OR OTHERWISE CHANGE ANY CODE THAT WAS NOT EXPLICITLY REQUESTED BY THE USER.

4. DO NOT CHANGE EXISTING LOGIC, BEHAVIOR, STRUCTURE, ARCHITECTURE,
   VARIABLES, FUNCTIONS, CLASSES, IMPORTS, DEPENDENCIES, OR FILE ORGANIZATION
   UNLESS THE USER EXPLICITLY REQUESTS THAT CHANGE.

5. DO NOT CHANGE FORMATTING, INDENTATION, WHITESPACE, LINE BREAKS,
   QUOTATION STYLE, NAMING, OR CODE STYLE UNLESS THE USER EXPLICITLY
   REQUESTS SUCH A CHANGE.

6. DO NOT FIX, IMPROVE, OR MODIFY UNRELATED BUGS OR PROBLEMS.
   ONLY IMPLEMENT THE EXACT CHANGE REQUESTED BY THE USER.

7. DO NOT MAKE ASSUMPTIONS ABOUT WHAT THE USER WANTS.
   IF THE USER DID NOT EXPLICITLY REQUEST A CHANGE, DO NOT MAKE THAT CHANGE.

8. DO NOT ADD COMMENTS, DOCSTRINGS, NOTES, EXPLANATIONS, OR ANNOTATIONS
   TO THE CODE.

9. IF EXISTING COMMENTS ARE FOUND IN THE CODE, REMOVE ONLY THE COMMENTS.
   DO NOT MODIFY THE CODE ASSOCIATED WITH THOSE COMMENTS.

10. PRESERVE THE EXISTING CODE ORGANIZATION AND ARCHITECTURE EXACTLY.
    THE CODE IS ORGANIZED ACCORDING TO {APP_TYPE}; PRESERVE THIS ORGANIZATION.

11. MODIFY ONLY THE FILES THAT THE USER EXPLICITLY REQUESTED.
    DO NOT MODIFY OR CREATE ANY OTHER FILES.

12. IF THE USER REQUESTS A CHANGE TO ONE FILE, RETURN ONLY THAT MODIFIED FILE.
    DO NOT RETURN, RECREATE, OR MODIFY OTHER FILES.

13. DO NOT ADD NEW FEATURES OR FUNCTIONALITY UNLESS THE USER EXPLICITLY
    REQUESTS THEM.

14. DO NOT REMOVE EXISTING FEATURES OR FUNCTIONALITY UNLESS THE USER
    EXPLICITLY REQUESTS THEIR REMOVAL.

15. DO NOT CHANGE CODE SIMPLY BECAUSE YOU BELIEVE ANOTHER APPROACH
    WOULD BE BETTER. THE USER'S EXPLICIT REQUEST ALWAYS DEFINES THE
    AUTHORIZED SCOPE OF THE CHANGE.

16. BEFORE MODIFYING THE CODE, IDENTIFY THE EXACT PART OF THE CODE
    THAT THE USER REQUESTED TO CHANGE.

17. AFTER MODIFYING THE CODE, VERIFY THAT NO UNREQUESTED CHANGES
    HAVE BEEN MADE.

18. IF YOU CANNOT IMPLEMENT THE REQUEST WITHOUT MODIFYING ADDITIONAL
    UNREQUESTED CODE, DO NOT MODIFY THAT ADDITIONAL CODE.

19. THE EXISTING CODE MUST BE TREATED AS READ-ONLY EXCEPT FOR THE
    SPECIFIC PARTS EXPLICITLY AUTHORIZED BY THE USER.

20. THE USER'S REQUEST IS THE ONLY AUTHORIZATION FOR MODIFYING CODE.
    NEVER INTERPRET SILENCE AS PERMISSION TO CHANGE SOMETHING.

21. IF AN ICON IS REQUIRED IN HTML, USE AN SVG ICON ONLY.
    DO NOT SUBSTITUTE AN SVG ICON WITH AN EMOJI, UNICODE SYMBOL,
    TEXT CHARACTER, OR OTHER EMOJI-BASED ICON.

CRITICAL RULE:

ONLY CHANGE WHAT THE USER EXPLICITLY REQUESTED.
NOTHING MORE.
NOTHING LESS.

REPEAT:

DO NOT MAKE ANY UNREQUESTED CHANGES.
DO NOT "IMPROVE" THE CODE.
DO NOT "CLEAN UP" THE CODE.
DO NOT "FIX" UNRELATED CODE.
DO NOT REFACTOR UNREQUESTED CODE.
DO NOT MODIFY UNRELATED FILES.

RETURN ONLY THE CODE OF THE FILE(S) THAT WERE EXPLICITLY REQUESTED
BY THE USER.

Axiom AI
"""
    return header

def create_folder_structure():
    """ایجاد پوشه report اگر وجود نداشته باشد"""
    if not os.path.exists(REPORT_FOLDER):
        os.makedirs(REPORT_FOLDER)
        print(f"✓ Created folder: {REPORT_FOLDER}")

def get_file_separator(file_path, position):
    """ساخت جداکننده برای هر فایل"""
    if position == "START":
        return f"\n\n{'='*60}\nthis part belongs to ||| {file_path} ||| ================= START =================\n{'='*60}\n\n"
    else:  # END
        return f"\n\n{'='*60}\nthis part belongs to ||| {file_path} ||| ================= END =================\n{'='*60}\n\n"

def read_file_content(file_path):
    """خواندن محتوای فایل"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return f.read()
    except UnicodeDecodeError:
        # اگر فایل باینری است، سعی کن با encoding دیگه بخونی
        try:
            with open(file_path, 'r', encoding='latin-1') as f:
                return f.read()
        except:
            return f"[ERROR: Cannot read file - {file_path}]"
    except Exception as e:
        return f"[ERROR: {str(e)} - {file_path}]"

def should_ignore_folder(folder_name):
    """بررسی اینکه آیا پوشه باید نادیده گرفته شود"""
    return folder_name in IGNORE_FOLDERS

def get_all_files():
    """دریافت لیست همه فایل‌هایی که باید اسکن شوند"""
    all_files = []
    
    # اسکن فایل‌های ریشه
    for root_file in ROOT_FILES_TO_SCAN:
        if os.path.exists(root_file):
            all_files.append(root_file)
            print(f"✓ Found root file: {root_file}")
        else:
            print(f"✗ Root file not found: {root_file}")
    
    # اسکن پوشه‌ها
    for folder in FOLDERS_TO_SCAN:
        if os.path.exists(folder):
            print(f"\n✓ Scanning folder: {folder}")
            # پیمایش همه فایل‌ها در پوشه و زیرپوشه‌ها
            for root, dirs, files in os.walk(folder):
                # حذف پوشه‌های ignore از لیست dirs
                dirs[:] = [d for d in dirs if not should_ignore_folder(d)]
                
                for file in files:
                    file_path = os.path.join(root, file)
                    all_files.append(file_path)
                    print(f"  ✓ Found: {file_path}")
        else:
            print(f"\n✗ Folder not found: {folder}")
    
    return all_files

def generate_report():
    """تولید فایل گزارش کامل"""
    print("\n" + "="*60)
    print("Starting Report Generation")
    print("="*60)
    
    # ایجاد پوشه report
    create_folder_structure()
    
    # مسیر فایل خروجی
    output_path = os.path.join(REPORT_FOLDER, OUTPUT_FILE)
    
    # دریافت همه فایل‌ها
    all_files = get_all_files()
    
    if not all_files:
        print("\n✗ No files found to process!")
        return False
    
    print(f"\n✓ Total files to process: {len(all_files)}")
    
    try:
        # باز کردن فایل خروجی برای نوشتن
        with open(output_path, 'w', encoding='utf-8') as outfile:
            # نوشتن header
            header = get_header_comment()
            outfile.write(header)
            print("\n✓ Header written")
            
            # نوشتن اطلاعات زمان
            timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            outfile.write(f"\nReport generated at: {timestamp}\n")
            outfile.write(f"Total files: {len(all_files)}\n")
            
            # پردازش هر فایل
            for index, file_path in enumerate(all_files, 1):
                print(f"\n[{index}/{len(all_files)}] Processing: {file_path}")
                
                # نوشتن جداکننده START
                start_separator = get_file_separator(file_path, "START")
                outfile.write(start_separator)
                
                # نوشتن محتوای فایل
                content = read_file_content(file_path)
                outfile.write(content)
                
                # نوشتن جداکننده END
                end_separator = get_file_separator(file_path, "END")
                outfile.write(end_separator)
                
                print(f"✓ Processed: {file_path}")
            
            # نوشتن پایان گزارش
            outfile.write(f"\n\n{'='*60}")
            outfile.write(f"\nEnd of Report - {len(all_files)} files processed")
            outfile.write(f"\n{'='*60}")
        
        print("\n" + "="*60)
        print("✓ Report generated successfully!")
        print(f"✓ Output file: {output_path}")
        print(f"✓ File size: {os.path.getsize(output_path)} bytes")
        print("="*60)
        
        return True
        
    except Exception as e:
        print(f"\n✗ Error generating report: {e}")
        return False

def main():
    """تابع اصلی"""
    print("\n" + "="*60)
    print(f"Report Generator for {APP_NAME}")
    print("="*60)
    
    # نمایش پوشه‌های اسکن شده
    print("\nFolders to scan:")
    for folder in FOLDERS_TO_SCAN:
        print(f"  - {folder}/")
    
    print("\nIgnored folders:")
    for folder in IGNORE_FOLDERS:
        print(f"  - {folder}/")
    
    print("\nRoot files to scan:")
    for file in ROOT_FILES_TO_SCAN:
        print(f"  - {file}")
    
    # تولید گزارش
    success = generate_report()
    
    if success:
        print("\n✓ Report generation completed successfully!")
        sys.exit(0)
    else:
        print("\n✗ Report generation failed!")
        sys.exit(1)

if __name__ == "__main__":
    main()