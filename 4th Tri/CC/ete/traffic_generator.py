import boto3
import urllib.request
import time
from concurrent.futures import ThreadPoolExecutor

REGION = "us-east-1"
ALB_NAME = "ete-web-alb"
REQUESTS = 200
WORKERS = 10

AWS_ACCESS_KEY_ID = ""
AWS_SECRET_ACCESS_KEY ="" 
AWS_SESSION_TOKEN = ""

elbv2 = boto3.client(
    "elbv2",
    region_name=REGION,
    aws_access_key_id=AWS_ACCESS_KEY_ID,
    aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
    aws_session_token=AWS_SESSION_TOKEN,
)

response = elbv2.describe_load_balancers(Names=[ALB_NAME])
dns_name = response["LoadBalancers"][0]["DNSName"]
url = f"http://{dns_name}/"

print("Target:", url)

def send_request(i):
    try:
        with urllib.request.urlopen(url, timeout=5) as r:
            body = r.read(120)
            return i, r.status, len(body)
    except Exception as e:
        return i, "ERROR", str(e)

start = time.time()

with ThreadPoolExecutor(max_workers=WORKERS) as executor:
    results = list(executor.map(send_request, range(1, REQUESTS + 1)))

elapsed = time.time() - start
success = sum(1 for _, status, _ in results if status == 200)

print(f"Completed: {REQUESTS}")
print(f"Successful HTTP 200 responses: {success}")
print(f"Elapsed: {elapsed:.2f} seconds")

for item in results[:10]:
    print(item)