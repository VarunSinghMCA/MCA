# launch_ec2.py

import boto3
import time

ec2 = boto3.resource('ec2')

instance = ec2.create_instances(
    ImageId='ami-xxxxxxxx',
    InstanceType='t3.micro', # Choose Free Instance Type
    MinCount=1,
    MaxCount=1
)[0]

print("Waiting for instance...")

instance.wait_until_running()

instance.reload()

print("Instance ID :", instance.id)
print("Public IP :", instance.public_ip_address)
# —-----------------------------------------------------
# Replace
# ami-xxxxxxxx
# with the Amazon Linux AMI available in your AWS Region.

