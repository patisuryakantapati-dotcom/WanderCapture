from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import mysql.connector
import random

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)

@app.route('/')
def index():
    return app.send_static_file('index.html')

DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': 'Banty@1234',
    'database': 'wandercapture'
}

def get_db_connection():
    conn = mysql.connector.connect(**DB_CONFIG)
    return conn

otp_store = {}

# -------- AUTH ROUTES --------

@app.route('/send-otp', methods=['POST'])
def send_otp():
    data = request.json
    phone = data.get("phone")
    if not phone:
        return jsonify({"error": "Phone number required"}), 400
    
    # Generate 6 digit mock OTP
    otp = str(random.randint(100000, 999999))
    otp_store[phone] = otp
    
    print(f"--- MOCK SMS ---")
    print(f"Sent OTP {otp} to phone {phone}")
    print(f"----------------")
    
    return jsonify({
        "message": f"OTP sent successfully to {phone}", 
        "mock_otp": otp
    }), 200

@app.route('/signup', methods=['POST'])
def signup():
    data = request.json
    full_name = data.get("fullName")
    email = data.get("email")
    phone = data.get("phone")
    password = data.get("password")
    role = data.get("role")
    otp = data.get("otp")

    if not all([full_name, email, phone, password, role, otp]):
        return jsonify({"error": "All fields including OTP are required"}), 400

    if otp_store.get(phone) != str(otp):
        return jsonify({"error": "Invalid or expired OTP"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
    user = cursor.fetchone()

    if user:
        cursor.close()
        conn.close()
        return jsonify({"error": "Email already exists"}), 400

    hashed_password = generate_password_hash(password)

    cursor.execute(
        "INSERT INTO users (name, email, phone, password, role) VALUES (%s, %s, %s, %s, %s)",
        (full_name, email, phone, hashed_password, role)
    )

    if role == 'photographer':
        cursor.execute(
            "INSERT INTO photographers (name, location, experience, specialties, bio, image) VALUES (%s, %s, %s, %s, %s, %s)",
            (full_name, "Unknown Location", "0 Years", "Not Specified", "Newly registered photographer.", "https://ui-avatars.com/api/?name=" + full_name.replace(" ", "+") + "&background=random")
        )

    conn.commit()
    cursor.close()
    conn.close()

    # Clear OTP
    if phone in otp_store:
        del otp_store[phone]

    return jsonify({"message": "Signup successful"}), 201

@app.route('/login', methods=['POST'])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")
    role = data.get("role")

    if not all([email, password, role]):
        return jsonify({"error": "All fields are required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users WHERE email = %s AND role = %s", (email, role))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if user:
        is_valid = False
        if user["password"].startswith(('pbkdf2:sha256:', 'scrypt:')):
            is_valid = check_password_hash(user["password"], password)
        else:
            is_valid = (user["password"] == password)

        if is_valid:
            # Check if photographer, get that ID manually (since 'users' doesn't store 'photographer_id')
            photographer_id = None
            if role == 'photographer':
                conn = get_db_connection()
                c2 = conn.cursor(dictionary=True)
                c2.execute("SELECT id FROM photographers WHERE name = %s", (user['name'],))
                p_record = c2.fetchone()
                if p_record:
                    photographer_id = p_record['id']
                c2.close()
                conn.close()

            user_data = {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "phone": user["phone"],
                "role": user["role"],
                "photographerId": photographer_id
            }
            return jsonify({"message": "Login successful", "user": user_data}), 200

    return jsonify({"error": "Invalid credentials"}), 401

# -------- DATA ROUTES --------

@app.route('/users/<email>', methods=['GET'])
def get_user_by_email(email):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id, name, email, phone, role, location, bio, image FROM users WHERE email = %s", (email,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()
    
    if user:
        return jsonify(user), 200
    return jsonify({"error": "User not found"}), 404

@app.route('/users/<email>', methods=['PUT'])
def update_user(email):
    data = request.json
    name = data.get("name")
    location = data.get("location")
    bio = data.get("bio")
    image = data.get("image")
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE users 
        SET name = %s, location = %s, bio = %s, image = COALESCE(%s, image) 
        WHERE email = %s
    """, (name, location, bio, image, email))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"message": "User updated successfully"}), 200

@app.route('/places', methods=['GET'])
def get_places():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM places")
    places = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(places)

@app.route('/places/<id>', methods=['GET'])
def get_place(id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        int_id = int(id)
        cursor.execute("SELECT * FROM places WHERE id = %s", (int_id,))
    except ValueError:
        return jsonify({"error": "Invalid ID format"}), 400
    place = cursor.fetchone()
    cursor.close()
    conn.close()
    if place:
        return jsonify(place)
    return jsonify({"error": "Not found"}), 404

@app.route('/places', methods=['POST'])
def add_place():
    data = request.json
    name = data.get("name")
    image = data.get("image")
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("INSERT INTO places (name, image) VALUES (%s, %s)", (name, image))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"message": "Place added successfully"}), 201

@app.route('/photographers', methods=['GET'])
def get_photographers():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM photographers")
    photographers = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(photographers)

@app.route('/photographers/<id>', methods=['GET'])
def get_photographer(id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        int_id = int(id)
        cursor.execute("SELECT * FROM photographers WHERE id = %s", (int_id,))
    except ValueError:
        # Fallback to search by name using LIKE
        cursor.execute("SELECT * FROM photographers WHERE name LIKE %s LIMIT 1", (f"{id}%",))
    
    photographer = cursor.fetchone()
    cursor.close()
    conn.close()
    if photographer:
        return jsonify(photographer)
    return jsonify({"error": "Not found"}), 404

@app.route('/photographers/<id>', methods=['PUT'])
def update_photographer(id):
    data = request.json
    name = data.get("name")
    location = data.get("location")
    bio = data.get("bio")
    image = data.get("image")
    
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        try:
            int_id = int(id)
            cursor.execute("""
                UPDATE photographers 
                SET name = %s, location = %s, bio = %s, image = COALESCE(%s, image) 
                WHERE id = %s
            """, (name, location, bio, image, int_id))
        except ValueError:
            # First find the literal ID by name mapping
            cursor.execute("SELECT id FROM photographers WHERE name LIKE %s LIMIT 1", (f"{id}%",))
            res = cursor.fetchone()
            if res:
                cursor.execute("""
                    UPDATE photographers 
                    SET name = %s, location = %s, bio = %s, image = COALESCE(%s, image) 
                    WHERE id = %s
                """, (name, location, bio, image, res['id']))
            else:
                return jsonify({"error": "Photographer not found"}), 404
                
        conn.commit()
    finally:
        cursor.close()
        conn.close()
    return jsonify({"message": "Photographer updated successfully"}), 200

@app.route('/search', methods=['GET'])
def search():
    query = request.args.get('q', '').lower()
    search_term = f"{query}%"

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("SELECT * FROM places WHERE LOWER(name) LIKE %s", (search_term,))
    places = cursor.fetchall()
    
    cursor.execute("SELECT * FROM photographers WHERE LOWER(name) LIKE %s", (search_term,))
    photographers = cursor.fetchall()
    
    cursor.close()
    conn.close()

    return jsonify({
        "places": places,
        "photographers": photographers
    })

@app.route('/book', methods=['POST'])
def create_booking():
    data = request.json
    
    customer_email = data.get("customerEmail")
    photographer_id = data.get("photographerId")
    package_name = data.get("packageName")
    price = data.get("price")
    duration = data.get("duration")
    booking_date = data.get("bookingDate")
    location = data.get("location")
    notes = data.get("notes")

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO bookings 
        (customer_email, photographer_id, package_name, price, duration, booking_date, location, notes)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
    """, (customer_email, photographer_id, package_name, price, duration, booking_date, location, notes))
    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Booking successful"}), 201

# -------- RUN --------
if __name__ == '__main__':
    app.run(host="localhost", port=8000, debug=True)