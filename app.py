from flask import Flask, render_template, jsonify, request, send_from_directory
import os
import configparser
import logging
import sqlite3
import random

app = Flask(__name__)

logging.basicConfig(
    filename='log.txt',
    level=logging.DEBUG,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Engine', 'Tracks')
DB_PATH = os.path.join(BASE_DIR, 'data.db')
SETTINGS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Engine', 'Setting')
SETTINGS_PATH = os.path.join(SETTINGS_DIR, 'setting.ini')

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
LAUNCHER_DIR = os.path.dirname(os.path.dirname(os.path.dirname(CURRENT_DIR)))
LAUNCHER_STATIC = os.path.join(LAUNCHER_DIR, 'static')

logging.info(f'BASE_DIR: {BASE_DIR}')
logging.info(f'BASE_DIR exists: {os.path.exists(BASE_DIR)}')
logging.info(f'LAUNCHER_STATIC: {LAUNCHER_STATIC}')
logging.info(f'LAUNCHER_STATIC exists: {os.path.exists(LAUNCHER_STATIC)}')




@app.route('/launcher-target-menu')
def launcher_target_menu():
    return send_from_directory(LAUNCHER_STATIC, 'js/developetargetmenu.js')



def ensure_settings_dir():
    if not os.path.exists(SETTINGS_DIR):
        os.makedirs(SETTINGS_DIR)
        logging.info(f'Created settings directory: {SETTINGS_DIR}')

def init_settings():
    ensure_settings_dir()
    config = configparser.ConfigParser()
    if not os.path.exists(SETTINGS_PATH):
        config['Volume'] = {'level': '100'}
        with open(SETTINGS_PATH, 'w') as f:
            config.write(f)
        logging.info(f'Created settings file: {SETTINGS_PATH}')
    return config

def get_volume_setting():
    config = configparser.ConfigParser()
    if os.path.exists(SETTINGS_PATH):
        config.read(SETTINGS_PATH)
        try:
            return int(config.get('Volume', 'level', fallback='100'))
        except:
            return 100
    return 100

def save_volume_setting(level):
    ensure_settings_dir()
    config = configparser.ConfigParser()
    if os.path.exists(SETTINGS_PATH):
        config.read(SETTINGS_PATH)
    if not config.has_section('Volume'):
        config.add_section('Volume')
    config.set('Volume', 'level', str(level))
    with open(SETTINGS_PATH, 'w') as f:
        config.write(f)
    logging.info(f'Saved volume setting: {level}')

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS artists (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            genre TEXT,
            folder_path TEXT
        )
    ''')
    conn.commit()
    conn.close()

def get_audio_files(directory):
    audio_extensions = ['.mp3', '.wav', '.flac', '.ogg', '.m4a', '.aac']
    files = []
    if os.path.exists(directory):
        for f in os.listdir(directory):
            full_path = os.path.join(directory, f)
            if os.path.isfile(full_path):
                ext = os.path.splitext(f)[1].lower()
                if ext in audio_extensions:
                    files.append(f)
    return sorted(files)

def get_subfolders(directory):
    folders = []
    if os.path.exists(directory):
        for f in os.listdir(directory):
            full_path = os.path.join(directory, f)
            if os.path.isdir(full_path):
                folders.append(f)
    return sorted(folders)

def parse_artist_info(directory):
    ini_path = os.path.join(directory, 'data.ini')
    artist_data = {'name': None, 'genre': None, 'headline': None, 'bottomline': None}
    if os.path.exists(ini_path):
        try:
            with open(ini_path, 'r', encoding='utf-8') as f:
                lines = f.readlines()
                for line in lines:
                    line = line.strip()
                    if '=' in line:
                        key, value = line.split('=', 1)
                        key = key.strip().lower()
                        value = value.strip()
                        if key == 'name':
                            artist_data['name'] = value
                        elif key == 'genre':
                            artist_data['genre'] = value
                        elif key == 'headline':
                            artist_data['headline'] = value
                        elif key == 'bottomline':
                            artist_data['bottomline'] = value
        except Exception as e:
            logging.error(f'Error reading ini file {ini_path}: {e}')
    return artist_data

def get_artist_profile_image(directory):
    for ext in ['png', 'jpg', 'jpeg']:
        img_path = os.path.join(directory, f'profile.{ext}')
        if os.path.exists(img_path):
            return f'profile.{ext}'
    return None

def get_slider_image(directory):
    slider_path = os.path.join(directory, 'Slider.png')
    if os.path.exists(slider_path):
        return 'Slider.png'
    return None

def save_artist_to_db(name, genre, folder_path):
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute('''
            INSERT OR REPLACE INTO artists (name, genre, folder_path)
            VALUES (?, ?, ?)
        ''', (name, genre, folder_path))
        conn.commit()
        conn.close()
        logging.info(f'Saved artist to DB: {name}, genre: {genre}')
    except Exception as e:
        logging.error(f'Error saving artist to DB: {e}')

def get_structure():
    init_db()
    structure = []
    logging.info('get_structure() called')
    logging.info(f'Checking BASE_DIR: {BASE_DIR}')
    logging.info(f'BASE_DIR exists: {os.path.exists(BASE_DIR)}')
    
    if os.path.exists(BASE_DIR):
        subfolders = get_subfolders(BASE_DIR)
        logging.info(f'Subfolders in BASE_DIR: {subfolders}')
        
        for item in subfolders:
            item_path = os.path.join(BASE_DIR, item)
            logging.info(f'Processing item: {item}')
            logging.info(f'Item path: {item_path}')
            logging.info(f'Item is dir: {os.path.isdir(item_path)}')
            
            artist_data = parse_artist_info(item_path)
            artist_name = artist_data['name']
            genre = artist_data['genre']
            logging.info(f'Artist name for {item}: {artist_name}')
            logging.info(f'Genre for {item}: {genre}')
            
            if artist_name:
                profile_image = get_artist_profile_image(item_path)
                save_artist_to_db(artist_name, genre, item)
                
                albums = []
                album_folders = get_subfolders(item_path)
                logging.info(f'Album folders for {item}: {album_folders}')
                
                for album in album_folders:
                    album_path = os.path.join(item_path, album)
                    tracks = get_audio_files(album_path)
                    logging.info(f'Tracks in album {album}: {tracks}')
                    albums.append({
                        'name': album,
                        'tracks': tracks,
                        'path': os.path.join(item, album).replace('\\', '/')
                    })
                singles = get_audio_files(item_path)
                logging.info(f'Singles for {item}: {singles}')
                structure.append({
                    'name': artist_name,
                    'path': item,
                    'albums': albums,
                    'singles': singles,
                    'type': 'artist',
                    'genre': genre,
                    'profile_image': profile_image
                })
            else:
                tracks = get_audio_files(item_path)
                logging.info(f'Tracks in category {item}: {tracks}')
                structure.append({
                    'name': item,
                    'path': item,
                    'tracks': tracks,
                    'type': 'category'
                })
    else:
        logging.error(f'BASE_DIR does not exist: {BASE_DIR}')
    
    logging.info(f'Final structure: {structure}')
    return structure

@app.route('/launcher-root-css')
def launcher_root_css():
    return send_from_directory(LAUNCHER_STATIC, 'css/root.css')


@app.route('/launcher-font')
def launcher_font():
    return send_from_directory(LAUNCHER_STATIC, 'css/font.css')


@app.route('/')
def index():
    logging.info('Index page requested')
    return render_template('index.html')

@app.route('/api/structure')
def api_structure():
    logging.info('API structure requested')
    structure = get_structure()
    logging.info(f'Returning structure: {structure}')
    return jsonify(structure)

@app.route('/api/slider')
def api_slider():
    logging.info('API slider requested')
    slider_data = []
    
    if os.path.exists(BASE_DIR):
        subfolders = get_subfolders(BASE_DIR)
        artists_with_slider = []
        
        for item in subfolders:
            item_path = os.path.join(BASE_DIR, item)
            artist_data = parse_artist_info(item_path)
            artist_name = artist_data['name']
            
            if artist_name:
                slider_image = get_slider_image(item_path)
                if slider_image and (artist_data['headline'] or artist_data['bottomline']):
                    artists_with_slider.append({
                        'name': artist_name,
                        'headline': artist_data['headline'],
                        'bottomline': artist_data['bottomline'],
                        'slider_image': slider_image,
                        'path': item
                    })
        
        if artists_with_slider:
            selected_artists = random.sample(artists_with_slider, min(5, len(artists_with_slider)))
            slider_data = selected_artists
    
    logging.info(f'Returning slider data: {slider_data}')
    return jsonify(slider_data)

@app.route('/api/track/<path:track_path>')
def get_track(track_path):
    logging.info(f'Track requested: {track_path}')
    full_path = os.path.join(BASE_DIR, track_path)
    logging.info(f'Full path: {full_path}')
    logging.info(f'File exists: {os.path.exists(full_path)}')
    directory = os.path.dirname(full_path)
    filename = os.path.basename(full_path)
    return send_from_directory(directory, filename)

@app.route('/api/artist_image/<path:artist_path>/<filename>')
def get_artist_image(artist_path, filename):
    full_path = os.path.join(BASE_DIR, artist_path)
    return send_from_directory(full_path, filename)

@app.route('/launcher-static/<path:filename>')
def launcher_static(filename):
    return send_from_directory(LAUNCHER_STATIC, filename)

@app.route('/api/volume', methods=['GET', 'POST'])
def api_volume():
    if request.method == 'GET':
        level = get_volume_setting()
        return jsonify({'volume': level})
    elif request.method == 'POST':
        data = request.get_json()
        level = data.get('volume', 100)
        level = max(0, min(200, int(level)))
        save_volume_setting(level)
        return jsonify({'volume': level})

if __name__ == '__main__':
    logging.info('Starting Axiom Music server...')
    print('Starting Axiom Music server...')
    print(f'BASE_DIR: {BASE_DIR}')
    print(f'BASE_DIR exists: {os.path.exists(BASE_DIR)}')
    print(f'LAUNCHER_STATIC: {LAUNCHER_STATIC}')
    print(f'LAUNCHER_STATIC exists: {os.path.exists(LAUNCHER_STATIC)}')
    if os.path.exists(BASE_DIR):
        print(f'Contents of BASE_DIR: {os.listdir(BASE_DIR)}')
        for item in os.listdir(BASE_DIR):
            item_path = os.path.join(BASE_DIR, item)
            if os.path.isdir(item_path):
                print(f'  {item}/')
                if os.path.exists(os.path.join(item_path, 'data.ini')):
                    print(f'    - data.ini found')
                for subitem in os.listdir(item_path):
                    subitem_path = os.path.join(item_path, subitem)
                    if os.path.isdir(subitem_path):
                        print(f'    {subitem}/')
                        for file in os.listdir(subitem_path):
                            print(f'      - {file}')
                    else:
                        print(f'    - {subitem}')
    app.run(host='0.0.0.0', port=5001, debug=True)