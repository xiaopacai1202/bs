# backend\app.py
from flask import Flask, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
import os
import uuid
import json
import warnings
import numpy as np
from datetime import datetime
from functools import wraps
import sqlite3
from flask_cors import CORS
app = Flask(__name__)

# ========== 配置路径 ==========
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIST = os.path.join(BASE_DIR, 'frontend', 'dist')
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
DB_PATH = os.path.join(BASE_DIR, 'data.db')
CORS(app, resources={r"/api/*": {"origins": "*"}})
ALLOWED_EXTENSIONS = {'csv', 'txt', 'json', 'bin', 'dat'}

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ========== 数据库初始化 ==========
def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            username TEXT PRIMARY KEY,
            password TEXT NOT NULL,
            email TEXT,
            role TEXT DEFAULT 'user',
            login_time TEXT
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS tokens (
            token TEXT PRIMARY KEY,
            username TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS signals (
            id TEXT PRIMARY KEY,
            filename TEXT NOT NULL,
            user_id TEXT,
            upload_time TEXT,
            status TEXT,
            file_path TEXT,
            stats TEXT
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS results (
            id TEXT PRIMARY KEY,
            signal_id TEXT,
            filename TEXT,
            modulation_type TEXT,
            confidence REAL,
            processing_time TEXT,
            process_time TEXT,
            probs TEXT,
            details TEXT
        )
    ''')
    
    conn.commit()
    conn.close()

init_db()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

# 初始化管理员
def init_admin():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM users WHERE username = ?', ('admin',))
    if not cursor.fetchone():
        cursor.execute('''
            INSERT INTO users (username, password, email, role, login_time)
            VALUES (?, ?, ?, ?, ?)
        ''', ('admin', 'admin123', 'admin@amr.com', 'admin', datetime.now().isoformat()))
        conn.commit()
    conn.close()

init_admin()

# ========== 数据库操作函数 ==========
def db_get_user(username):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM users WHERE username = ?', (username,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def db_add_user(user_data):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO users (username, password, email, role, login_time)
        VALUES (?, ?, ?, ?, ?)
    ''', (user_data['username'], user_data['password'], 
          user_data.get('email', ''), user_data.get('role', 'user'),
          user_data.get('loginTime', datetime.now().isoformat())))
    conn.commit()
    conn.close()

def db_update_user(username, updates):
    conn = get_db()
    cursor = conn.cursor()
    for key, value in updates.items():
        if key == 'loginTime':  
            key = 'login_time'
        cursor.execute(f'UPDATE users SET {key} = ? WHERE username = ?', (value, username))
    conn.commit()
    conn.close()

def db_add_token(token, username):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('INSERT INTO tokens (token, username) VALUES (?, ?)', (token, username))
    conn.commit()
    conn.close()

def db_get_token(token):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM tokens WHERE token = ?', (token,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def db_delete_token(token):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM tokens WHERE token = ?', (token,))
    conn.commit()
    conn.close()

def db_add_signal(signal_data):
    conn = get_db()
    cursor = conn.cursor()
    stats_json = json.dumps(signal_data.get('stats', {}))
    cursor.execute('''
        INSERT INTO signals (id, filename, user_id, upload_time, status, file_path, stats)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (signal_data['id'], signal_data['filename'], signal_data['userId'],
          signal_data['uploadTime'], signal_data['status'], 
          signal_data['filePath'], stats_json))
    conn.commit()
    conn.close()

def db_get_signal(signal_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM signals WHERE id = ?', (signal_id,))
    row = cursor.fetchone()
    conn.close()
    if row:
        data = dict(row)
        data['stats'] = json.loads(data['stats']) if data['stats'] else {}
        return data
    return None

def db_delete_signal(signal_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM signals WHERE id = ?', (signal_id,))
    conn.commit()
    conn.close()

def db_list_signals(user_id=None, page=1, page_size=20):
    conn = get_db()
    cursor = conn.cursor()
    
    if user_id:
        cursor.execute('SELECT * FROM signals WHERE user_id = ? ORDER BY upload_time DESC LIMIT ? OFFSET ?',
                      (user_id, page_size, (page-1)*page_size))
    else:
        cursor.execute('SELECT * FROM signals ORDER BY upload_time DESC LIMIT ? OFFSET ?',
                      (page_size, (page-1)*page_size))
    
    rows = cursor.fetchall()
    conn.close()
    
    signals = []
    for row in rows:
        data = dict(row)
        data['stats'] = json.loads(data['stats']) if data['stats'] else {}
        signals.append(data)
    return signals

def db_add_result(result_data):
    conn = get_db()
    cursor = conn.cursor()
    probs_json = json.dumps(result_data.get('probs', []))
    details_json = json.dumps(result_data.get('details', {}))
    cursor.execute('''
        INSERT INTO results (id, signal_id, filename, modulation_type, confidence, 
                           processing_time, process_time, probs, details)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (result_data['id'], result_data.get('signalId'), result_data.get('filename'),
          result_data.get('modulationType'), result_data.get('confidence'),
          result_data.get('processingTime'), result_data.get('processTime'),
          probs_json, details_json))
    conn.commit()
    conn.close()

def db_get_result(result_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM results WHERE id = ?', (result_id,))
    row = cursor.fetchone()
    conn.close()
    if row:
        data = dict(row)
        data['probs'] = json.loads(data['probs']) if data['probs'] else []
        data['details'] = json.loads(data['details']) if data['details'] else {}
        return data
    return None
def db_list_results(user_id=None, signal_ids=None):
    """获取识别结果列表"""
    conn = get_db()
    cursor = conn.cursor()
    
    if signal_ids:
        # 根据信号ID列表查询（用于前端批量获取当前用户的结果）
        placeholders = ','.join('?' * len(signal_ids))
        cursor.execute(f'''
            SELECT * FROM results 
            WHERE signal_id IN ({placeholders}) 
            ORDER BY process_time DESC
        ''', signal_ids)
    else:
        cursor.execute('SELECT * FROM results ORDER BY process_time DESC LIMIT 100')
    
    rows = cursor.fetchall()
    conn.close()
    
    results = []
    for row in rows:
        data = dict(row)
        data['probs'] = json.loads(data['probs']) if data['probs'] else []
        data['details'] = json.loads(data['details']) if data['details'] else {}
        data['signalId'] = data['signal_id']
        data['modulationType'] = data['modulation_type']
        data['processTime'] = data['process_time']
        data['processingTime'] = data['processing_time']
        results.append(data)
    return results
def db_delete_results_by_signal(signal_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM results WHERE signal_id = ?', (signal_id,))
    conn.commit()
    conn.close()

# 调制类型
MODULATION_CLASSES = [
    '8PSK', 'AM-DSB', 'AM-SSB', 'BPSK', 'CPFSK', 'GFSK',
    'PAM4', 'QAM16', 'QAM64', 'QPSK', 'WBFM'
]

def api_response(code=200, message="success", data=None):
    return jsonify({"code": code, "message": message, "data": data})

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def require_auth(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return api_response(401, "未授权"), 401
        token = auth_header.replace('Bearer ', '')
        token_data = db_get_token(token)
        if not token_data:
            return api_response(401, "无效的token"), 401
        request.current_user = token_data['username']
        return f(*args, **kwargs)
    return decorated_function

def mock_evaluate(X_list, label_list):
    warnings.filterwarnings('ignore')
    X_np = np.array(X_list, dtype=np.float32)
    
    if isinstance(X_np, (list, tuple)):
        batch_size = len(X_np)
    elif hasattr(X_np, 'shape') and len(X_np.shape) > 0:
        batch_size = X_np.shape[0]
    else:
        batch_size = 1
    
    np.random.seed(42)
    random_logits = np.random.randn(batch_size, 11)
    random_logits = random_logits - np.max(random_logits, axis=1, keepdims=True)
    exp_logits = np.exp(random_logits)
    probs = exp_logits / np.sum(exp_logits, axis=1, keepdims=True)
    
    predictions = np.argmax(probs, axis=1)
    str_labels = [MODULATION_CLASSES[i] for i in predictions]
    
    return {
        "status": "success",
        "message": f"Evaluated {len(str_labels)} samples (random mode)",
        "labels": str_labels,
        "probs": probs.tolist()
    }

# ========== API路由 ==========

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return api_response(400, "用户名和密码不能为空")
    
    user = db_get_user(username)
    if not user or user['password'] != password:
        return api_response(500, "用户名或密码错误")
    
    token = str(uuid.uuid4())
    db_add_token(token, username)
    db_update_user(username, {'loginTime': datetime.now().isoformat()})
    
    return api_response(200, "success", {
        "token": token,
        "username": username,
        "role": user['role']
    })

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    username = data.get('username')
    
    if not username or not data.get('password'):
        return api_response(400, "信息不完整")
    
    if db_get_user(username):
        return api_response(500, "用户名已存在")
    
    db_add_user({
        'username': username,
        'password': data['password'],
        'email': data.get('email', ''),
        'role': 'user',
        'loginTime': datetime.now().isoformat()
    })
    
    return api_response(200, "注册成功", "注册成功")

@app.route('/api/auth/user', methods=['GET'])
@require_auth
def get_user_info():
    user = db_get_user(request.current_user)
    if user:
        user = dict(user)
        user.pop('password', None)
    return api_response(200, "success", user)

@app.route('/api/auth/password', methods=['PUT'])
@require_auth
def change_password():
    data = request.get_json() or {}
    old_pwd = data.get('oldPassword')
    new_pwd = data.get('newPassword')
    
    user = db_get_user(request.current_user)
    if user['password'] != old_pwd:
        return api_response(500, "原密码错误")
    
    db_update_user(request.current_user, {'password': new_pwd})
    return api_response(200, "密码修改成功", "密码修改成功")

@app.route('/api/signal/upload', methods=['POST'])
@require_auth
def upload_signal():
    print(f"收到上传请求: user={request.current_user}")
    if 'file' not in request.files:
        return api_response(500, "没有文件")
    
    file = request.files['file']
    user_id = request.form.get('userId', request.current_user)
    
    if file.filename == '':
        return api_response(500, "文件名不能为空")
    
    if not allowed_file(file.filename):
        return api_response(500, "不支持的文件格式")
    
    try:
        signal_id = str(uuid.uuid4())
        original_filename = file.filename
        safe_filename = f"{signal_id}_{secure_filename(original_filename)}"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], safe_filename)
        
        file.save(file_path)
        
        signal_data = {
            'id': signal_id,
            'filename': original_filename,
            'userId': user_id,
            'uploadTime': datetime.now().isoformat(),
            'status': 'uploaded',
            'filePath': file_path,
            'stats': {
                'sampleCount': np.random.randint(1000, 50000),
                'iMean': round(np.random.uniform(-0.1, 0.1), 4),
                'qMean': round(np.random.uniform(-0.1, 0.1), 4),
                'iStd': round(np.random.uniform(0.2, 0.8), 4),
                'qStd': round(np.random.uniform(0.2, 0.8), 4),
                'amplitudeMean': round(np.random.uniform(0.5, 1.2), 4),
                'amplitudeStd': round(np.random.uniform(0.1, 0.4), 4)
            }
        }
        
        db_add_signal(signal_data)
        print(f"已保存到数据库: id={signal_id}, user={user_id}")
        return api_response(200, "success", {
            "signalId": signal_id,
            "filename": original_filename,
            "uploadTime": signal_data['uploadTime'],
            "stats": signal_data['stats']
        })
        
    except Exception as e:
        return api_response(500, f"上传失败: {str(e)}")

# 【关键新增】文件下载接口 - 用于历史记录重新解析
@app.route('/api/signal/download/<signal_id>', methods=['GET'])
@require_auth
def download_signal(signal_id):
    signal = db_get_signal(signal_id)
    if not signal:
        return api_response(404, "信号不存在")
    
    if not os.path.exists(signal['file_path']):
        return api_response(404, "文件已删除")
    
    return send_from_directory(
        os.path.dirname(signal['file_path']),
        os.path.basename(signal['file_path']),
        as_attachment=True,
        download_name=signal['filename']
    )

@app.route('/api/signal/eval', methods=['POST'])
@require_auth
def evaluate_signal():
    try:
        data = request.get_json() or {}
        X_list = data.get("X")
        label_list = data.get("labels", [])
        frame_filenames = data.get("frameFilenames", [])
        frame_signal_ids = data.get("frameSignalIds", [])
        signal_ids = data.get("signalIds", [])
        signal_id = data.get("signalId")  # 兼容旧前端
        
        if not X_list:
            return api_response(500, "缺少 X 数据")
        
        if not signal_id and isinstance(signal_ids, list) and len(signal_ids) > 0:
            signal_id = signal_ids[0]

        if not signal_id:
            return api_response(400, "缺少 signalId，请先上传文件")
        
        # 验证 signalId 存在
        signal = db_get_signal(signal_id)
        if not signal:
            return api_response(404, "信号不存在")
        
        result = mock_evaluate(X_list, label_list)
        
        # 逐帧保存结果，支持每帧归属不同 signalId（多文件批量识别）
        for idx, (label, probs) in enumerate(zip(result['labels'], result['probs'])):
            result_id = str(uuid.uuid4())
            row_signal_id = (
                frame_signal_ids[idx]
                if isinstance(frame_signal_ids, list) and idx < len(frame_signal_ids) and frame_signal_ids[idx]
                else signal_id
            )
            display_filename = (
                frame_filenames[idx]
                if isinstance(frame_filenames, list) and idx < len(frame_filenames) and frame_filenames[idx]
                else signal['filename']
            )
            
            result_data = {
                'id': result_id,
                'signalId': row_signal_id,
                'filename': display_filename,
                'modulationType': label,
                'confidence': float(max(probs)),
                'processingTime': f"{np.random.randint(100, 800)}ms",
                'processTime': datetime.now().isoformat(),
                'probs': probs,
                'details': {
                    'frameIndex': idx,
                    'totalFrames': len(result['labels']),
                    'algorithm': 'CNN-Eval',
                    'version': 'v2.0'
                }
            }
            db_add_result(result_data)

        # 识别完成后更新所有参与识别的信号状态
        ids_to_update = set()
        ids_to_update.add(signal_id)
        if isinstance(signal_ids, list):
            for sid in signal_ids:
                if sid:
                    ids_to_update.add(sid)
        if isinstance(frame_signal_ids, list):
            for sid in frame_signal_ids:
                if sid:
                    ids_to_update.add(sid)

        conn = get_db()
        cursor = conn.cursor()
        for sid in ids_to_update:
            cursor.execute('UPDATE signals SET status = ? WHERE id = ?', ('completed', sid))
        conn.commit()
        conn.close()
        
        print(f"【关联保存】已更新 {len(ids_to_update)} 个信号状态，保存 {len(result['labels'])} 个识别结果")
        return jsonify(result)
        
    except Exception as e:
        print(f"评估失败: {str(e)}")
        return api_response(500, f"评估失败: {str(e)}")
@app.route('/api/signal/recognize', methods=['POST'])
@require_auth
def recognize_modulation():
    print(f"【收到识别请求】{request.get_json()}")
    data = request.get_json() or {}
    signal_id = data.get('signalId')
    
    signal = db_get_signal(signal_id)
    if not signal:
        return api_response(500, "信号不存在")
    
    X_mock = np.random.randn(1, 2, 128).tolist()
    labels_mock = [["QPSK", 0]] * 1
    
    result = mock_evaluate(X_mock, labels_mock)
    
    result_id = str(uuid.uuid4())
    result_data = {
        'id': result_id,
        'signalId': signal_id,
        'filename': signal['filename'],
        'modulationType': result['labels'][0] if result['labels'] else 'Unknown',
        'confidence': max(result['probs'][0]) if result['probs'] else 0,
        'processingTime': f"{np.random.randint(200, 2000)}ms",
        'processTime': datetime.now().isoformat(),
        'probs': result['probs'],
        'details': {'algorithm': 'CNN-Based Classifier', 'version': 'v2.1'}
    }
    
    db_add_result(result_data)
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('UPDATE signals SET status = ? WHERE id = ?', ('completed', signal_id))
    conn.commit()
    conn.close()
    
    return api_response(200, "success", result_data)

@app.route('/api/signal/results/<result_id>', methods=['GET'])
@require_auth
def get_result(result_id):
    result = db_get_result(result_id)
    if not result:
        return api_response(500, "结果不存在")
    return api_response(200, "success", result)

@app.route('/api/signal/history', methods=['GET'])
@require_auth
def get_history():
    """获取当前用户的信号历史（严格隔离）"""
    user_id = request.current_user  # 从 token 获取，不可伪造
    
    conn = get_db()
    cursor = conn.cursor()
    
    # 【关键】只查当前用户的数据
    cursor.execute(
        'SELECT * FROM signals WHERE user_id = ? ORDER BY upload_time DESC LIMIT 100',
        (user_id,)
    )
    rows = cursor.fetchall()
    conn.close()
    
    signals = []
    for row in rows:
        data = dict(row)
        data['stats'] = json.loads(data['stats']) if data['stats'] else {}
        signals.append(data)
    
    return api_response(200, "success", signals)

@app.route('/api/signal/<signal_id>', methods=['DELETE'])
@require_auth
def delete_signal(signal_id):
    signal = db_get_signal(signal_id)
    if not signal:
        return api_response(500, "信号不存在")
    
    # 先删文件
    if os.path.exists(signal['file_path']):
        try:
            os.remove(signal['file_path'])
        except:
            pass
    
    # 再删数据库记录
    db_delete_results_by_signal(signal_id)
    db_delete_signal(signal_id)
    
    return api_response(200, "success", "删除成功")

@app.route('/api/signal/batch', methods=['POST'])
@require_auth
def batch_recognize():
    data = request.get_json() or {}
    signal_ids = data.get('signalIds', [])
    results = []
    
    for sid in signal_ids:
        signal = db_get_signal(sid)
        if signal:
            X_mock = np.random.randn(1, 2, 128).tolist()
            result = mock_evaluate(X_mock, [["QPSK", 0]])
            
            result_id = str(uuid.uuid4())
            result_data = {
                'id': result_id,
                'signalId': sid,
                'filename': signal['filename'],
                'modulationType': result['labels'][0],
                'confidence': max(result['probs'][0]),
                'processTime': datetime.now().isoformat()
            }
            db_add_result(result_data)
            
            conn = get_db()
            cursor = conn.cursor()
            cursor.execute('UPDATE signals SET status = ? WHERE id = ?', ('completed', sid))
            conn.commit()
            conn.close()
            
            results.append(result_data)
    
    return api_response(200, "success", results)

@app.route('/api/health', methods=['GET'])
def health():
    return api_response(200, "success", {
        "status": "UP",
        "service": "flask-amr-backend",
        "modulation_classes": MODULATION_CLASSES
    })
@app.route('/api/signal/results', methods=['GET'])
@require_auth
def get_results_list():
    """获取当前用户的所有识别结果"""
    user_id = request.current_user
    
    # 获取该用户的所有信号ID
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT id FROM signals WHERE user_id = ?', (user_id,))
    signal_rows = cursor.fetchall()
    
    if not signal_rows:
        conn.close()
        return api_response(200, "success", [])
    
    signal_ids = [row['id'] for row in signal_rows]
    
    # 查询这些信号的结果
    placeholders = ','.join('?' * len(signal_ids))
    cursor.execute(f'''
        SELECT * FROM results 
        WHERE signal_id IN ({placeholders}) 
        ORDER BY process_time DESC
    ''', signal_ids)
    
    rows = cursor.fetchall()
    conn.close()
    
    results = []
    for row in rows:
        data = dict(row)
        # 解析 JSON 字段
        try:
            data['probs'] = json.loads(data['probs']) if data['probs'] else []
        except:
            data['probs'] = []
        try:
            data['details'] = json.loads(data['details']) if data['details'] else {}
        except:
            data['details'] = {}
        
        # 字段名转换（下划线转驼峰）
        data['signalId'] = data.get('signal_id', '')
        data['modulationType'] = data.get('modulation_type', 'Unknown')
        data['processTime'] = data.get('process_time', '')
        data['processingTime'] = data.get('processing_time', '')
        
        results.append(data)
    
    return api_response(200, "success", results)
# ========== 前端托管路由 ==========

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    if not path or path == 'index.html':
        return send_from_directory(FRONTEND_DIST, 'index.html')
    
    file_path = os.path.join(FRONTEND_DIST, path)
    
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return send_from_directory(FRONTEND_DIST, path)
    
    return send_from_directory(FRONTEND_DIST, 'index.html')

# ========== 启动 ==========

if __name__ == '__main__':
    print(f"Frontend dist: {FRONTEND_DIST}")
    print(f"Upload folder: {UPLOAD_FOLDER}")
    print(f"Database: {DB_PATH}")
    print(f"API endpoints available at /api/*")
    app.run(host='0.0.0.0', port=8080, debug=False, threaded=True)