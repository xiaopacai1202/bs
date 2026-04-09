import sqlite3
import json

conn = sqlite3.connect('data.db')
cursor = conn.cursor()

print("=== 用户表 ===")
cursor.execute("SELECT username, role FROM users;")
for row in cursor.fetchall():
    print(row)

print("\n=== 信号表（最近5条）===")
cursor.execute("SELECT id, filename, user_id, status FROM signals ORDER BY upload_time DESC LIMIT 5;")
for row in cursor.fetchall():
    print(f"ID: {row[0][:8]}..., 文件: {row[1][:20]}, 用户: {row[2]}, 状态: {row[3]}")

print("\n=== 识别结果表（最近5条）===")
cursor.execute("SELECT id, signal_id, filename, modulation_type, confidence FROM results ORDER BY process_time DESC LIMIT 5;")
rows = cursor.fetchall()
if rows:
    for row in rows:
        print(f"结果ID: {row[0][:8]}..., 信号ID: {row[1][:8]}..., 文件: {row[2][:15]}, 调制: {row[3]}, 置信度: {row[4]:.2f}")
else:
    print("【警告】results 表为空！识别结果根本没存进来！")

print("\n=== 信号与结果关联检查 ===")
cursor.execute("""
    SELECT s.id, s.filename, s.user_id, r.modulation_type 
    FROM signals s 
    LEFT JOIN results r ON s.id = r.signal_id 
    ORDER BY s.upload_time DESC LIMIT 5;
""")
for row in cursor.fetchall():
    has_result = "✅ 有结果" if row[3] else "❌ 无结果"
    print(f"{row[0][:8]}... | {row[1][:15]} | 用户:{row[2]} | {has_result}")

conn.close()