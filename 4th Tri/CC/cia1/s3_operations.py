import boto3

# -----------------------------
# Create S3 client
# -----------------------------
s3 = boto3.client('s3')

bucket_name = "2547254-bucket"

# -----------------------------
# 1. Upload file to S3
# -----------------------------
file_name = "userfile.xlsx"

s3.upload_file(
    file_name,
    bucket_name,
    "./ufolder/userfile.xlsx"
)

print("Upload Successful: userfile.xlsx uploaded to S3")

# -----------------------------
# 2. List objects in bucket
# -----------------------------
response = s3.list_objects_v2(Bucket=bucket_name)

print("\nObjects in bucket:")

if "Contents" in response:
    for obj in response["Contents"]:
        print("-", obj["Key"])
else:
    print("Bucket is empty")

# -----------------------------
# 3. Create Lifecycle Rule
# -----------------------------
lifecycle_configuration = {
    "Rules": [
        {
            "ID": "LifecycleRule-2547254",
            "Status": "Enabled",

            # Apply to all objects in bucket
            "Filter": {},

            # Option 1: Transition to cheaper storage
            "Transitions": [
                {
                    "Days": 30,
                    "StorageClass": "STANDARD_IA"
                }
            ]
        }
    ]
}

s3.put_bucket_lifecycle_configuration(
    Bucket=bucket_name,
    LifecycleConfiguration=lifecycle_configuration
)

print("\nLifecycle rule created successfully (30 days → STANDARD_IA)")