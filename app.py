import os
import re
import html
import time
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

# Cache structure
cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 600  # 10 minutes in seconds
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def strip_html_tags(html_str):
    if not html_str:
        return ""
    # Convert code and strong tags to readable markdown-like format
    text = html_str
    text = re.sub(r'<code>(.*?)</code>', r'`\1`', text)
    text = re.sub(r'<strong>(.*?)</strong>', r'*\1*', text)
    text = re.sub(r'<b>(.*?)</b>', r'*\1*', text)
    # Remove other tags
    text = re.sub(r'<[^>]+>', '', text)
    # Decode HTML entities
    text = html.unescape(text)
    # Clean up whitespace
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def fetch_and_parse_feed():
    headers = {'User-Agent': 'Mozilla/5.0'}
    req = urllib.request.Request(FEED_URL, headers=headers)
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    entries = root.findall('.//{http://www.w3.org/2005/Atom}entry')
    
    parsed_notes = []
    item_id_counter = 0
    
    for entry in entries:
        title_elem = entry.find('{http://www.w3.org/2005/Atom}title')
        updated_elem = entry.find('{http://www.w3.org/2005/Atom}updated')
        link_elem = entry.find('{http://www.w3.org/2005/Atom}link')
        content_elem = entry.find('{http://www.w3.org/2005/Atom}content')
        
        date_str = title_elem.text if title_elem is not None else "Unknown Date"
        timestamp = updated_elem.text if updated_elem is not None else ""
        
        # Link details
        link_url = ""
        if link_elem is not None:
            link_url = link_elem.attrib.get('href', '')
            
        content_html = content_elem.text if content_elem is not None else ""
        
        # Parse content HTML into atomic updates
        if content_html:
            # Check for <h3> headers (e.g. Feature, Change, Security, Announcement, Deprecation)
            pattern = r'<h3>(.*?)</h3>(.*?)(?=<h3>|$)'
            matches = re.findall(pattern, content_html, re.DOTALL)
            
            if not matches:
                # Fallback if no <h3> tags
                plain_text = strip_html_tags(content_html)
                parsed_notes.append({
                    "id": f"note_{item_id_counter}",
                    "date": date_str,
                    "timestamp": timestamp,
                    "link": link_url,
                    "type": "Update",
                    "body": content_html.strip(),
                    "plain_text": plain_text
                })
                item_id_counter += 1
            else:
                for tag, content in matches:
                    tag_name = tag.strip()
                    body_content = content.strip()
                    plain_text = strip_html_tags(body_content)
                    
                    parsed_notes.append({
                        "id": f"note_{item_id_counter}",
                        "date": date_str,
                        "timestamp": timestamp,
                        "link": link_url,
                        "type": tag_name,
                        "body": body_content,
                        "plain_text": plain_text
                    })
                    item_id_counter += 1
        else:
            # Empty content fallback
            parsed_notes.append({
                "id": f"note_{item_id_counter}",
                "date": date_str,
                "timestamp": timestamp,
                "link": link_url,
                "type": "Update",
                "body": "<p>No details provided.</p>",
                "plain_text": "No details provided."
            })
            item_id_counter += 1
            
    return parsed_notes

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    current_time = time.time()
    
    if force_refresh or cache["data"] is None or (current_time - cache["last_fetched"] > CACHE_DURATION):
        try:
            cache["data"] = fetch_and_parse_feed()
            cache["last_fetched"] = current_time
            return jsonify({
                "success": True,
                "notes": cache["data"],
                "source": "fresh_fetch",
                "last_fetched": cache["last_fetched"]
            })
        except Exception as e:
            # If fetch fails but we have cached data, return the cached data with a warning
            if cache["data"] is not None:
                return jsonify({
                    "success": True,
                    "notes": cache["data"],
                    "source": "cache_fallback",
                    "error": str(e),
                    "last_fetched": cache["last_fetched"]
                })
            return jsonify({
                "success": False,
                "error": str(e)
            }), 500
    
    return jsonify({
        "success": True,
        "notes": cache["data"],
        "source": "cache",
        "last_fetched": cache["last_fetched"]
    })

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
